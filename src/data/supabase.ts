import type { MesaFn, MesaPedido, MesaResposta } from '../../supabase/functions/_shared/jogos/mesa.ts'
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import { slugUser, toEmail } from './login'
import type { ArquivoFn, CoffeeLine, JogoRes, Wallet, RowTable, Rows, AccountEdit, AiContext, AiProposal, AiStage, Backend, Handlers, Message, Parceria, Poder, Pos, Profile, CassinoPainel, Torneio, Project, Requisicao, Snapshot, Task, TaskNote } from '../types'
import type { Bloqueio } from '../game/vigia'
import { ROW_TABLES } from '../types'
import type { Escolha, JogoCassino, Rodada } from '../cassino/regras'
import type { Bolao } from '../cassino/bolao'
import type { Bingo } from '../cassino/bingo'

function pt(e: { message: string }): Error {
  const m = e.message
  if (/invalid login/i.test(m)) return new Error('Usuário ou senha incorretos.')
  if (/already registered/i.test(m)) return new Error('Esse e-mail já tem conta. Use "Entrar".')
  if (/password/i.test(m) && /6/.test(m)) return new Error('A senha precisa de pelo menos 6 caracteres.')
  if (/row-level security/i.test(m)) return new Error('Sem permissão para isso.')
  if (/exceeded the maximum allowed size|payload too large/i.test(m)) return new Error('Arquivo grande demais (máx. 20 MB).')
  if (/captcha/i.test(m)) return new Error('Confirme que não é robô (a caixinha acima do botão) e tente de novo.')
  if (/rate limit|too many/i.test(m)) return new Error('Muitas tentativas. Espere alguns minutos e tente de novo.')
  if (/email not confirmed/i.test(m)) return new Error('Confirme seu e-mail antes de entrar (veja sua caixa de entrada).')
  return new Error(m)
}

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const
  private sb: SupabaseClient
  private office: RealtimeChannel | null = null

  constructor(url: string, key: string) {
    this.sb = createClient(url, key)
  }

  /** token da sessão, pra chamar as funções (Drive) */
  async token() {
    const { data } = await this.sb.auth.getSession()
    return data.session?.access_token ?? ''
  }

  // chaves pessoais da ponte de tarefas (Conectar IA)
  async chaves() {
    const { data, error } = await this.sb.from('api_tokens').select('id, nome, dica, criado, usado').order('criado', { ascending: false })
    if (error) throw pt(error)
    return data as { id: string; nome: string; dica: string; criado: string; usado: string | null }[]
  }
  async criarChave(nome: string) {
    const { data, error } = await this.sb.rpc('criar_token', { p_nome: nome })
    if (error) throw pt(error)
    return data as string
  }
  async apagarChave(id: string) {
    const { error } = await this.sb.from('api_tokens').delete().eq('id', id)
    if (error) throw pt(error)
  }

  async currentUserId() {
    const { data } = await this.sb.auth.getSession()
    return data.session?.user.id ?? null
  }

  async needsSetup() {
    const { data, error } = await this.sb.rpc('needs_setup')
    return !error && data === true
  }

  async signUp(login: string, password: string, name: string, captcha?: string) {
    const user = slugUser(login)
    const { error } = await this.sb.rpc('setup_admin', { p_user: user, p_pass: password, p_name: name })
    if (error) throw pt(error)
    return this.signIn(user, password, captcha)
  }

  async signIn(login: string, password: string, captcha?: string) {
    const { data, error } = await this.sb.auth.signInWithPassword({ email: toEmail(login), password, options: captcha ? { captchaToken: captcha } : undefined })
    if (error) throw pt(error)
    return data.user.id
  }

  async signOut() { await this.sb.auth.signOut() }

  async accountName() {
    const { data } = await this.sb.auth.getUser()
    return (data.user?.user_metadata?.name as string | undefined) ?? data.user?.email?.split('@')[0] ?? ''
  }

  /** a API devolve no máximo 1000 linhas por vez: busca em páginas (o plano passa disso) */
  private async every(k: RowTable): Promise<{ data: unknown[]; error: { message: string } | null }> {
    const out: unknown[] = []
    for (let i = 0; ; i += 1000) {
      const { data, error } = await this.sb.from(k).select('*').order('created_at').order('id').range(i, i + 999)
      if (error) return { data: [], error }
      out.push(...data)
      if (data.length < 1000) return { data: out, error: null }
    }
  }

  async loadAll(): Promise<Snapshot> {
    const [p, t, m, n, pj] = await Promise.all([
      this.sb.from('profiles').select('*'),
      this.sb.from('tasks').select('*'),
      this.sb.from('messages').select('*').order('created_at', { ascending: false }).limit(400),
      this.sb.from('task_notes').select('*').order('created_at').limit(3000),
      this.sb.from('projects').select('*').order('created_at'),
    ])
    const tables = ROW_TABLES
    const extra = await Promise.all(tables.map(k => this.every(k)))
    // tabelas da v4: antes da migração não existem, o escritório abre sem elas
    const rows = Object.fromEntries(tables.map((k, i) => [k, extra[i].error ? [] : extra[i].data])) as Snapshot['rows']
    const err = p.error ?? t.error ?? m.error
    if (err) throw pt(err)
    // task_notes só existe depois do SQL v3; sem ela o escritório abre igual
    const notes = n.error ? [] : (n.data as TaskNote[])
    // projects só existe depois do SQL v7
    const projects = pj.error ? [] : (pj.data as Project[])
    return { profiles: p.data as Profile[], tasks: t.data as Task[], messages: (m.data as Message[]).reverse(), notes, projects, rows }
  }

  async upsertProfile(p: Profile) {
    const { rank: _rank, is_admin: _adm, dept: _dept, estudio_dono: _dono, aprova_estudio: _ap, cassino: _cs, ...row } = p // cargo, adm, sala, marcas do Estúdio e do cassino são do servidor
    const { data, error } = await this.sb.from('profiles').upsert(row).select().single()
    if (error) throw pt(error)
    return data as Profile
  }

  async setRank(target: string, rank: number) {
    const { error } = await this.sb.rpc('set_rank', { target, new_rank: rank })
    if (error) throw pt(error)
  }

  async setDept(target: string, dept: string, desk: number) {
    const { error } = await this.sb.rpc('admin_set_dept', { target, p_dept: dept, p_desk: desk })
    if (error) throw pt(error)
  }

  async setDoor(dept: string, open: boolean) {
    const { error } = await this.sb.rpc('set_door', { p_dept: dept, p_open: open })
    if (error) throw pt(error)
  }

  async setCurtains(dept: string, open: boolean) {
    const { error } = await this.sb.rpc('set_curtains', { p_dept: dept, p_open: open })
    if (error) throw pt(error)
  }

  async setSalaGerente(dept: string, on: boolean) {
    const { error } = await this.sb.rpc('set_sala_gerente', { p_dept: dept, p_on: on })
    if (error) throw pt(error)
  }

  async setDeptLook(dept: string, flag: string | null, canais: boolean, vendas?: boolean) {
    const { error } = await this.sb.rpc('set_dept_look', { p_dept: dept, p_flag: flag, p_canais: canais, p_vendas: vendas ?? null })
    if (error) throw pt(error)
  }

  async setDeptTipo(dept: string, tipo: string | null) {
    const { error } = await this.sb.rpc('set_dept_tipo', { p_dept: dept, p_tipo: tipo ?? '' })
    if (error) throw pt(error)
  }

  async setDeptAbas(dept: string, abas: string[] | null) {
    const { error } = await this.sb.rpc('set_dept_abas', { p_dept: dept, p_abas: abas })
    if (error) throw pt(error)
  }

  async parceria(de: string, para: string, modulo: string, acao: 'pedir' | 'aceitar' | 'recusar' | 'sair') {
    const { data, error } = await this.sb.rpc('parceria', { p_de: de, p_para: para, p_modulo: modulo, p_acao: acao })
    if (error) throw pt(error)
    const r = (Array.isArray(data) ? data[0] : data) as Parceria | null
    return r?.id ? r : null
  }

  async requisicaoMudar(id: string, acao: string, p: Record<string, unknown>) {
    const { data, error } = await this.sb.rpc('requisicao_mudar', { p_id: id, p_acao: acao, p })
    if (error) throw pt(error)
    return data as Requisicao | null
  }

  async planoAgendar(id: string, data: string | null, dono: string | null) {
    const { error } = await this.sb.rpc('plano_agendar', { p_id: id, p_data: data, p_dono: dono })
    if (error) throw pt(error)
  }

  async planoReservar(id: string, tarefa: string) {
    const { data, error } = await this.sb.rpc('plano_reservar', { p_id: id, p_tarefa: tarefa })
    if (error) throw pt(error)
    return !!data
  }

  async planoSoltar(id: string, tarefa: string) {
    const { error } = await this.sb.rpc('plano_soltar', { p_id: id, p_tarefa: tarefa })
    if (error) throw pt(error)
  }

  async createAccount(user: string, password: string, name: string, rank: number, dept?: string) {
    const { data, error } = await this.sb.rpc('admin_create_user', { p_user: user, p_pass: password, p_name: name, p_rank: rank, ...(dept ? { p_dept: dept } : {}) })
    if (error) throw pt(error)
    const p = await this.sb.from('profiles').select('*').eq('id', data as string).single()
    if (p.error) throw pt(p.error)
    return p.data as Profile
  }

  async setPassword(target: string, password: string) {
    const { error } = await this.sb.rpc('admin_set_password', { target, p_pass: password })
    if (error) throw pt(error)
  }

  async accountLogins() {
    const { data, error } = await this.sb.rpc('admin_logins')
    if (error) throw pt(error)
    return Object.fromEntries((data as { id: string; login: string }[]).map(r => [r.id, r.login]))
  }

  async updateAccount(target: string, a: AccountEdit) {
    const { error } = await this.sb.rpc('admin_update_user', { target, p_name: a.name, p_role: a.role, p_rank: a.rank, p_admin: a.is_admin, p_user: a.user })
    if (error) throw pt(error)
  }

  async deleteAccount(target: string, heir: string) {
    const { error } = await this.sb.rpc('admin_delete_user', { target, heir })
    if (error) throw pt(error)
  }

  async uploadPhoto(userId: string, blob: Blob) {
    const path = `${userId}/rosto-${Date.now()}.png`
    const { error } = await this.sb.storage.from('avatars').upload(path, blob, { contentType: 'image/png', upsert: true })
    if (error) throw pt(error)
    return this.sb.storage.from('avatars').getPublicUrl(path).data.publicUrl
  }

  async upsertTask(t: Task) {
    // manda sempre a linha inteira: project_id null é como a tarefa volta para "Sem projeto"
    const row = t
    // upsert num card criado por outra pessoa cai na regra de insert (autor = eu) e o banco barra: atualiza primeiro
    const up = await this.sb.from('tasks').update(row).eq('id', t.id).select('id')
    if (up.error) throw pt(up.error)
    if (up.data.length) return
    const { error } = await this.sb.from('tasks').insert(row)
    if (error) throw pt(error)
  }

  async upsertProject(p: Project) {
    const { error } = await this.sb.from('projects').upsert(p)
    if (error) throw pt(error)
  }

  async upsertRow<K extends RowTable>(table: K, r: Rows[K]) {
    const { error } = await this.sb.from(table).upsert(r)
    if (error) throw pt(error)
  }

  /** carteira: saldo (somado no banco), itens comprados e o extrato recente (o crédito é só do servidor) */
  async wallet(): Promise<Wallet> {
    const [log, own, sal, lat] = await Promise.all([
      this.sb.from('coffee_log').select('amount,reason,ref,created_at').order('created_at', { ascending: false }).limit(200),
      this.sb.from('coffee_log').select('ref').eq('reason', 'compra'),
      this.sb.rpc('cafe_saldo'),
      this.sb.rpc('latinha_saldo'),
    ])
    if (log.error) { if (/does not exist|schema cache/i.test(log.error.message)) return { balance: 0, owned: [], log: [], latinhas: 0 }; throw pt(log.error) }
    const lines = (log.data ?? []) as CoffeeLine[]
    // sem a função nova (antes da migration) soma o que veio
    const balance = sal.error ? lines.reduce((n, l) => n + l.amount, 0) : (sal.data as number)
    return { balance, owned: (own.data ?? []).map(l => l.ref as string), log: lines, latinhas: lat.error ? 0 : (lat.data as number) }
  }

  async claimCoffee(): Promise<CoffeeLine[]> {
    const { data, error } = await this.sb.rpc('claim_coffee')
    if (error) { if (/does not exist|schema cache/i.test(error.message)) return []; throw pt(error) }
    return (data ?? []) as CoffeeLine[]
  }

  async jogosDesafios(): Promise<CoffeeLine[]> {
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
    const { data, error } = await this.sb.from('coffee_log').select('amount,reason,ref,created_at').eq('reason', 'desafio').like('ref', `${hoje}:%`)
    if (error) throw pt(error)
    return (data ?? []) as CoffeeLine[]
  }

  async buyItem(item: string) {
    const { error } = await this.sb.rpc('buy_item', { item })
    if (error) throw pt(error)
  }

  private async cassino(fn: string, args: Record<string, unknown>) {
    const { data, error } = await this.sb.rpc(fn, args)
    if (error) throw pt(error)
    return data as Rodada
  }
  cassinoJogar(jogo: JogoCassino, aposta: number, e: Escolha) { return this.cassino('cassino_jogar', { p_jogo: jogo, p_aposta: aposta, p_escolha: e }) }
  cassinoAbrir(jogo: JogoCassino, aposta: number, e: Escolha) { return this.cassino('cassino_abrir', { p_jogo: jogo, p_aposta: aposta, p_escolha: e }) }
  cassinoAcao(id: string, acao: string, casa?: number) { return this.cassino('cassino_acao', { p_rodada: id, p_acao: acao, p_casa: casa ?? null }) }
  async cassinoEstado(jogo: JogoCassino) { return (await this.cassino('cassino_estado', { p_jogo: jogo })) ?? null }
  cassinoPainel() { return this.rpc<CassinoPainel>('cassino_painel') }
  cassinoMesada() { return this.rpc<number>('cassino_mesada') }
  async torneioCriar(jogo: Torneio['jogo'], premio: number, horas: number) { await this.rpc<null>('cassino_torneio_criar', { p_jogo: jogo, p_premio: premio, p_horas: horas }) }
  async torneioCancelar(id: string) { await this.rpc<null>('cassino_torneio_cancelar', { tid: id }) }
  async cassinoTaxa(taxa: number) { await this.rpc<null>('cassino_taxa', { p_taxa: taxa }) }
  async cassinoPresente(para: string, valor: number, item: string | null, rotulo: string, nota: string) {
    await this.rpc<null>('cassino_presente', { p_para: para, p_valor: valor, p_item: item, p_rotulo: rotulo, p_nota: nota })
  }
  async setCassino(id: string, on: boolean) { await this.rpc<null>('admin_set_cassino', { target: id, sim: on }) }

  async mesas(fn: MesaFn, pedido: MesaPedido = {}): Promise<MesaResposta> {
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 15000)
    const { data, error } = await this.sb.functions.invoke('mesas', { body: { fn, ...pedido }, signal: abort.signal }).finally(() => clearTimeout(timer))
    if (error) {
      let message = error.message
      try { if (error.context instanceof Response) message = (await error.context.json()).error ?? message } catch { /* mantém mensagem de conexão */ }
      throw new Error(message)
    }
    if (data?.error) throw new Error(data.error)
    return data as MesaResposta
  }

  async jogos(fn: 'iniciar' | 'fim' | 'virar', args: Record<string, unknown>) {
    const { data, error } = await this.sb.rpc('jogos_' + fn, args)
    if (error) throw pt(error)
    return data as JogoRes
  }

  arquivo<T>(fn: ArquivoFn, args: Record<string, unknown> = {}) { return this.rpc<T>('am_' + fn, args) }

  private async rpc<T>(fn: string, args?: Record<string, unknown>) {
    const { data, error } = await this.sb.rpc(fn, args)
    if (error) throw pt(error)
    return data as T
  }
  bolaoEstado() { return this.rpc<Bolao>('bolao_estado') }
  poderesEstado() { return this.rpc<Poder[]>('poderes_estado') }
  async megafone(texto: string) { await this.rpc<null>('megafone', { texto }) }
  visaoBolao() { return this.rpc<{ u: string; n: number }[]>('visao_bolao') }
  bolaoComprar() { return this.rpc<Bolao>('bolao_comprar') }
  bingoEstado() { return this.rpc<Bingo>('bingo_estado') }
  async bingoComprar(gratis: boolean) {
    const { data, error } = await this.sb.rpc('bingo_comprar', { gratis })
    if (error) throw new Error(error.message)
    return data as Bingo
  }
  trocarLatinha() { return this.rpc<number>('trocar_latinha') }
  async jogosBloqueio() { return (await this.rpc<Bloqueio | null>('jogos_bloqueio')) ?? null }

  async joinGroup(gid: string, join: boolean) {
    const { error } = await this.sb.rpc('group_join', { gid, p_join: join })
    if (error) throw pt(error)
  }

  async upsertRows<K extends RowTable>(table: K, rs: Rows[K][]) {
    for (let i = 0; i < rs.length; i += 200) {
      const { error } = await this.sb.from(table).upsert(rs.slice(i, i + 200))
      if (error) throw pt(error)
    }
  }

  async deleteRow(table: RowTable, id: string) {
    const { error } = await this.sb.from(table).delete().eq('id', id)
    if (error) throw pt(error)
  }

  async deleteProject(id: string) {
    const { error } = await this.sb.from('projects').delete().eq('id', id)
    if (error) throw pt(error)
  }

  async askAI(prompt: string, context: AiContext, onStage: (s: AiStage) => void, signal: AbortSignal) {
    const { data, error } = await this.sb.from('ai_requests').insert({ asked_by: context.me.id, prompt, context }).select('id').single()
    if (error) throw pt(error)
    const t0 = Date.now()
    while (!signal.aborted) {
      await new Promise(r => setTimeout(r, 2000))
      const { data: r, error: e } = await this.sb.from('ai_requests').select('status, result, error').eq('id', data.id).single()
      if (e) throw pt(e)
      if (r.status === 'done') return r.result as AiProposal
      if (r.status === 'error') throw new Error(r.error || 'A IA não conseguiu montar a proposta.')
      onStage(r.status)
      if (r.status === 'pending' && Date.now() - t0 > 45000) throw new Error('A IA do seu PC não respondeu. Ela está ligada? (veja “Ligar a IA neste PC”)')
      if (Date.now() - t0 > 240000) throw new Error('A IA demorou demais. Tente de novo com um pedido menor.')
    }
    throw new Error('Cancelado.')
  }

  async saveTrail(userId: string, dia: string, pts: number[]) {
    const { error } = await this.sb.from('trilha').upsert({ user_id: userId, dia, pts, updated_at: new Date().toISOString() })
    if (error) throw pt(error)
  }

  async loadTrails(dia: string) {
    const { data, error } = await this.sb.from('trilha').select('user_id, pts').eq('dia', dia)
    return error ? [] : (data as { user_id: string; pts: number[] }[])
  }

  async pruneTrails(userId: string, antes: string) {
    await this.sb.from('trilha').delete().eq('user_id', userId).lt('dia', antes)
  }

  async aiOnline() {
    const { data: { session } } = await this.sb.auth.getSession()
    if (!session) return false
    const { data } = await this.sb.from('ai_bridge').select('seen_at').eq('id', session.user.id).maybeSingle()
    return !!data && Date.now() - new Date(data.seen_at).getTime() < 90000
  }

  async deleteTask(id: string) {
    const { error } = await this.sb.from('tasks').delete().eq('id', id)
    if (error) throw pt(error)
  }

  async sendMessage(m: Message) {
    const { error } = await this.sb.from('messages').insert(m)
    if (error) throw pt(error)
  }

  async uploadFile(taskId: string, file: File) {
    if (file.size > 20 * 1024 * 1024) throw new Error('Arquivo grande demais (máx. 20 MB).')
    const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').slice(-80)
    const path = `${taskId}/${crypto.randomUUID().slice(0, 8)}-${safe}`
    const { error } = await this.sb.storage.from('anexos').upload(path, file, { contentType: file.type || 'application/octet-stream' })
    if (error) throw pt(error)
    return path
  }

  private urls = new Map<string, { url: string; until: number }>()
  async fileUrl(path: string, download?: string) {
    const key = path + '|' + (download ?? '')
    const hit = this.urls.get(key)
    if (hit && hit.until > Date.now()) return hit.url
    const { data, error } = await this.sb.storage.from('anexos').createSignedUrl(path, 3600, download ? { download } : undefined)
    if (error) throw pt(error)
    this.urls.set(key, { url: data.signedUrl, until: Date.now() + 50 * 60000 })
    return data.signedUrl
  }

  async deleteFile(path: string) {
    const { error } = await this.sb.storage.from('anexos').remove([path])
    if (error) throw pt(error)
  }

  async addNote(n: TaskNote) {
    const { error } = await this.sb.from('task_notes').insert(n)
    if (error) throw pt(error)
  }

  async deleteNote(id: string) {
    const { error } = await this.sb.from('task_notes').delete().eq('id', id)
    if (error) throw pt(error)
  }

  connect(userId: string, h: Handlers) {
    const db = this.sb
      .channel('db')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, pl => {
        if (pl.eventType === 'DELETE') h.profileDeleted((pl.old as { id: string }).id)
        else h.profile(pl.new as Profile)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, pl => {
        if (pl.eventType === 'DELETE') h.taskDeleted((pl.old as { id: string }).id)
        else h.task(pl.new as Task)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, pl => h.message(pl.new as Message))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_notes' }, pl => {
        if (pl.eventType === 'DELETE') h.noteDeleted((pl.old as { id: string }).id)
        else h.note(pl.new as TaskNote)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, pl => {
        if (pl.eventType === 'DELETE') h.projectDeleted((pl.old as { id: string }).id)
        else h.project(pl.new as Project)
      })
    for (const k of ROW_TABLES)
      db.on('postgres_changes', { event: '*', schema: 'public', table: k }, pl => {
        if (pl.eventType === 'DELETE') h.rowDeleted(k, (pl.old as { id: string }).id)
        else h.row(k, pl.new as Rows[typeof k])
      })
    db.subscribe()

    const office = this.sb.channel('office', { config: { presence: { key: userId }, broadcast: { self: false } } })
    office
      .on('presence', { event: 'sync' }, () => h.online(Object.keys(office.presenceState())))
      .on('broadcast', { event: 'pos' }, ({ payload }) => h.pos(payload.id as string, payload.p as Pos))
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') await office.track({ at: Date.now() })
      })
    this.office = office

    return () => {
      this.sb.removeChannel(db)
      this.sb.removeChannel(office)
      this.office = null
    }
  }

  sendPos(userId: string, p: Pos) {
    this.office?.send({ type: 'broadcast', event: 'pos', payload: { id: userId, p } })
  }
}
