import { useEffect, useRef, useState } from 'react'
import { drawAvatar, onPhotoLoad } from '../chibi/sprite'
import { apagarLapide, carregarArquivo, cartorioPerguntas, cartorioResponder, darLance, exumar, fecharEspolio, homenagear, itemName, primeiroNome, refreshWallet, setUi, useStore } from '../store'
import type { EspolioItem, Falecido, Pergunta } from '../types'
import { Fundo } from './Fundo'
import { Ph } from './Icon'
import '../arquivo.css'

const erroDe = (e: unknown) => (e instanceof Error ? e.message : 'Não deu certo.')
const mes = (d: string | null) => (d ? new Date(d).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }) : '?')
function tempoDeCasa(f: Falecido) {
  if (!f.entrou) return ''
  const m = Math.max(0, Math.round((Date.parse(f.saiu) - Date.parse(f.entrou)) / (30.44 * 864e5)))
  return m < 1 ? 'menos de 1 mês de casa' : m < 12 ? `${m} ${m === 1 ? 'mês' : 'meses'} de casa` : `${Math.floor(m / 12)} ano${m >= 24 ? 's' : ''}${m % 12 ? ` e ${m % 12} m` : ''} de casa`
}
function falta(fim: string) {
  const ms = Date.parse(fim) - Date.now()
  if (ms <= 0) return 'fechado'
  const h = Math.floor(ms / 36e5)
  return h >= 24 ? `fecha em ${Math.floor(h / 24)}d ${h % 24}h` : `fecha em ${h}h ${Math.floor((ms % 36e5) / 6e4)}min`
}

/** retrato do chibi de quem saiu, em pixel grande */
function Retrato({ f, size = 64 }: { f: Falecido; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const draw = () => {
      const c = ref.current?.getContext('2d')
      if (!c) return
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 32, 32)
      if (f.avatar) { c.setTransform(2, 0, 0, 2, 0, 0); drawAvatar(c, f.avatar, f.photo, 0, 0, 'down', 0) }
      else { c.fillStyle = '#6c6f7c'; c.fillRect(10, 6, 12, 20) }
    }
    draw()
    return f.photo ? onPhotoLoad(f.photo, draw) : undefined
  }, [f])
  return <canvas ref={ref} width={32} height={32} className="am-retrato" style={{ width: size, height: size }} />
}

export function ArquivoMorto() {
  const id = useStore(s => s.lapide), arq = useStore(s => s.arquivo), me = useStore(s => s.meId), adm = useStore(s => !!(s.meId && s.profiles[s.meId]?.is_admin))
  const wallet = useStore(s => s.wallet)
  const fechar = () => setUi({ lapide: null })
  useEffect(() => { void carregarArquivo(); void refreshWallet() }, [])
  const f = id ? arq?.falecidos.find(x => x.id === id) : undefined
  return (
    <Fundo className="modal-bg" onMouseDown={e => e.target === e.currentTarget && fechar()}>
      <section className="jan am" role="dialog" aria-label="Arquivo Morto">
        <div className="jg-bar am-bar">
          {f && <button className="btn ghost sm" onClick={() => setUi({ lapide: '' })} aria-label="Voltar"><Ph n="caret-left" size={18} /></button>}
          <h2 className="am-titulo">🪦 Arquivo Morto</h2>
          <span className="grow" />
          <span className="cs-saldo"><Ph n="coffee" size={16} fill /> <b>{wallet ? wallet.balance : '…'}</b></span>
          <button className="btn ghost sm" onClick={fechar} aria-label="Fechar"><Ph n="x" size={18} /></button>
        </div>
        {!arq ? <p className="am-vazio">Abrindo o arquivo…</p> : f ? <Lapide f={f} me={me!} adm={adm} /> : (
          <div className="am-corpo">
            <p className="am-sub">Aqui descansam os colegas que saíram. Deixe uma vela, uma flor ou um recado. Enquanto o espólio está aberto, quem passa no cartório pode disputar os bens.</p>
            {!arq.falecidos.length && <p className="am-vazio">Ninguém por aqui ainda. Que continue assim.</p>}
            <div className="am-grade">
              {[...arq.falecidos].reverse().map(x => {
                const hoje = arq.homenagens.filter(h => h.falecido === x.id && h.dia === arq.hoje && h.tipo !== 'livro').length
                const aberto = !!x.espolio_fim && Date.parse(x.espolio_fim) > Date.now()
                return (
                  <button key={x.id} className="am-card" onClick={() => setUi({ lapide: x.id })}>
                    <Retrato f={x} size={48} />
                    <b>{x.nome}</b>
                    <small>{x.role}{x.dept ? ' · ' + x.dept : ''}</small>
                    <small>{mes(x.entrou)} – {mes(x.saiu)}</small>
                    {aberto && <span className="am-tag">⚖️ espólio aberto</span>}
                    {hoje > 0 && <span className="am-tag calmo">🕯️ {hoje} hoje</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </section>
    </Fundo>
  )
}

function Lapide({ f, me, adm }: { f: Falecido; me: string; adm: boolean }) {
  const arq = useStore(s => s.arquivo)!
  const [msg, setMsg] = useState(''), [texto, setTexto] = useState(''), [quiz, setQuiz] = useState<Pergunta[] | null>(null)
  const [cava, setCava] = useState<EspolioItem | null>(null)
  const faz = async (p: Promise<unknown>, ok = '') => { setMsg(''); try { await p; if (ok) setMsg(ok) } catch (e) { setMsg(erroDe(e)) } }
  const homs = arq.homenagens.filter(h => h.falecido === f.id)
  const hoje = homs.filter(h => h.dia === arq.hoje)
  const livro = homs.filter(h => h.tipo === 'livro').sort((a, b) => b.created_at.localeCompare(a.created_at))
  const itens = arq.itens.filter(i => i.falecido === f.id)
  const aberto = !!f.espolio_fim && Date.parse(f.espolio_fim) > Date.now()
  const cart = arq.cartorio.find(c => c.falecido === f.id && c.user_id === me)
  const jaFiz = (t: 'vela' | 'flor' | 'livro') => hoje.some(h => h.tipo === t && h.user_id === me)

  if (cava) return <Exumacao item={cava} f={f} onFim={async pego => { await faz(exumar(cava.id, pego), pego ? 'Veio assombrado. Um fantasma vai te seguir por 7 dias. 👻' : 'Desenterrado em paz. O bem é seu.'); setCava(null) }} />
  if (quiz) return <Cartorio f={f} quiz={quiz} onFim={r => { setQuiz(null); setMsg(r) }} />

  return (
    <div className="am-corpo am-lapide">
      <div className="am-pedra">
        <Retrato f={f} size={96} />
        <div>
          <h3>{f.nome}</h3>
          <p className="am-cargo">{f.role}{f.dept ? ' · ' + f.dept : ''}</p>
          <p className="am-datas">{mes(f.entrou)} – {mes(f.saiu)}{tempoDeCasa(f) ? ' · ' + tempoDeCasa(f) : ''}</p>
          {f.epitafio && <p className="am-epitafio">“{f.epitafio}”</p>}
          <p className="am-hoje">🕯️ {hoje.filter(h => h.tipo === 'vela').length} · 🌼 {hoje.filter(h => h.tipo === 'flor').length} hoje</p>
        </div>
      </div>

      <div className="am-acoes">
        <button className="btn sm" disabled={jaFiz('vela')} onClick={() => faz(homenagear(f.id, 'vela'), 'Vela acesa. 🕯️')}>🕯️ Acender vela</button>
        <button className="btn sm" disabled={jaFiz('flor')} onClick={() => faz(homenagear(f.id, 'flor'), 'Flor deixada. 🌼')}>🌼 Deixar flor</button>
      </div>
      {msg && <p className={'am-msg' + (/INDEFERIDO|Falta|não|Não|já/.test(msg) ? ' ruim' : '')}>{msg}</p>}

      {!f.manual && itens.length > 0 && (
        <section className="am-espolio">
          <h4>⚖️ Espólio {aberto ? <small>{falta(f.espolio_fim!)}</small> : <small>partilhado</small>}</h4>
          {aberto && !cart?.aprovado && (
            <div className="am-cartorio">
              <p>Para disputar os bens, prove no cartório que conhecia {f.nome.split(' ')[0]}. Errou uma, <b>INDEFERIDO</b>: volte amanhã.</p>
              <button className="btn sm" disabled={cart?.tentou_dia === arq.hoje} onClick={() => faz(cartorioPerguntas(f.id).then(setQuiz))}>
                {cart?.tentou_dia === arq.hoje ? 'Cartório fechado até amanhã' : '📜 Ir ao cartório'}
              </button>
            </div>
          )}
          {aberto && cart?.aprovado && <p className="am-ok">✅ Deferido. Um lance fechado por bem; o maior leva, e o café do lance é queimado. Quem perde recebe de volta.</p>}
          <ul className="am-itens">
            {itens.map(i => <Item key={i.id} i={i} me={me} aberto={aberto} pode={!!cart?.aprovado} faz={faz} cavar={() => setCava(i)} />)}
          </ul>
        </section>
      )}

      <section className="am-livro">
        <h4>📖 Livro de condolências</h4>
        {!jaFiz('livro') && (
          <div className="am-escreve">
            <input value={texto} maxLength={200} placeholder={`Um recado para ${f.nome.split(' ')[0]}…`} onChange={e => setTexto(e.target.value)} />
            <button className="btn sm" disabled={texto.trim().length < 2} onClick={() => faz(homenagear(f.id, 'livro', texto.trim()).then(() => setTexto('')))}>Assinar</button>
          </div>
        )}
        {!livro.length && <p className="am-vazio">Ninguém assinou ainda.</p>}
        {livro.map(h => <p key={h.id} className="am-recado"><b>{primeiroNome(h.user_id)}</b> {h.texto} <small>{new Date(h.created_at).toLocaleDateString('pt-BR')}</small></p>)}
      </section>

      {adm && (
        <div className="am-adm">
          {aberto && <button className="btn ghost sm" onClick={() => confirm('Fechar o espólio agora e fazer a partilha?') && faz(fecharEspolio(f.id), 'Espólio partilhado.')}>Fechar espólio agora</button>}
          <button className="btn ghost sm danger" onClick={() => confirm(`Apagar a lápide de ${f.nome}? Lances em aberto são devolvidos.`) && faz(apagarLapide(f.id).then(() => setUi({ lapide: '' })))}>Apagar lápide</button>
        </div>
      )}
    </div>
  )
}

function Item({ i, me, aberto, pode, faz, cavar }: { i: EspolioItem; me: string; aberto: boolean; pode: boolean; faz: (p: Promise<unknown>, ok?: string) => Promise<void>; cavar: () => void }) {
  const [v, setV] = useState('')
  const nome = i.tipo === 'cafe' ? `Pote de ${i.valor} ☕` : itemName(i.ref)
  return (
    <li className="am-item">
      <span className="am-bem">{i.tipo === 'cafe' ? '🫙' : '🎁'} <b>{nome}</b> <small>{i.lances} lance{i.lances === 1 ? '' : 's'}</small></span>
      {aberto ? (i.meu !== null ? <span className="am-meu">seu lance: {i.meu} ☕</span> : pode && (
        <span className="am-lance">
          <input type="number" min={1} max={9999} value={v} placeholder="☕" onChange={e => setV(e.target.value)} />
          <button className="btn sm" disabled={!(Number(v) >= 1)} onClick={() => faz(darLance(i.id, Math.round(Number(v))), 'Lance lacrado. 🔒')}>Lacrar</button>
        </span>
      )) : !i.vencedor ? <span className="am-meu">ninguém quis</span> : i.vencedor === me && !i.exumado_em ? (
        <button className="btn sm am-cavar" onClick={cavar}>⛏️ Desenterrar ({i.lance} ☕)</button>
      ) : <span className="am-meu">{primeiroNome(i.vencedor)} levou por {i.lance} ☕{i.exumado_em ? (i.assombrado ? ' 👻' : ' ⛏️') : ' · ainda enterrado'}</span>}
    </li>
  )
}

function Cartorio({ f, quiz, onFim }: { f: Falecido; quiz: Pergunta[]; onFim: (msg: string) => void }) {
  const [resp, setResp] = useState<number[]>([]), [i, setI] = useState(0), [carimbo, setCarimbo] = useState<null | boolean>(null)
  const envia = async (r: number[]) => {
    try {
      const x = await cartorioResponder(f.id, r)
      setCarimbo(x.aprovado)
      setTimeout(() => onFim(x.aprovado ? 'DEFERIDO ✅ Pode dar seus lances.' : `INDEFERIDO. Acertou ${x.certas ?? 0} de ${x.total ?? quiz.length}. O cartório reabre amanhã.`), 1600)
    } catch (e) { onFim(erroDe(e)) }
  }
  const q = quiz[i]
  return (
    <div className="am-corpo am-cart">
      <p className="am-sub">📜 Cartório do Arquivo Morto · processo de {f.nome} · pergunta {Math.min(i + 1, quiz.length)} de {quiz.length}</p>
      {carimbo !== null ? <div className={'am-carimbo ' + (carimbo ? 'sim' : 'nao')}>{carimbo ? 'DEFERIDO' : 'INDEFERIDO'}</div> : q && (
        <>
          <h3>{q.texto}</h3>
          <div className="am-opcoes">
            {q.opcoes.map((o, k) => <button key={k} className="btn" onClick={() => { const r = [...resp, k]; setResp(r); if (i + 1 < quiz.length) setI(i + 1); else void envia(r) }}>{o}</button>)}
          </div>
        </>
      )}
    </div>
  )
}

const W = 288
/** Exumação: cave no ritmo (barra) sem o fantasma ver. Pego = o bem vem assombrado. */
function Exumacao({ item, f, onFim }: { item: EspolioItem; f: Falecido; onFim: (pego: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [fim, setFim] = useState<null | boolean>(null)
  const st = useRef({ cav: 0, erros: 0, pego: false, fx: 40, fdir: 1, fala: '', falaAte: 0, flash: 0, acabou: false, olha: 0 })
  const META = 8
  const cava = () => {
    const g = st.current
    if (g.acabou) return
    const t = performance.now(), pos = (Math.sin(t / 380) + 1) / 2, bom = pos > 0.4 && pos < 0.6
    const vendo = g.olha > 0
    if (vendo) { g.pego = true; g.fala = 'QUEM ESTÁ AÍ?!'; g.falaAte = t + 1400 }
    if (bom) { g.cav++; g.flash = t + 150 } else { g.erros++; g.fala = 'Shhh… barulho!'; g.falaAte = t + 900; if (g.erros >= 3) { g.pego = true; g.fala = 'O fantasma ouviu!'; g.falaAte = t + 1400 } }
    if (g.cav >= META) { g.acabou = true; setTimeout(() => setFim(g.pego), 700) }
  }
  useEffect(() => {
    const el = ref.current, c = el?.getContext('2d')
    if (!el || !c) return
    let raf = 0, last = performance.now()
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); cava() } }
    window.addEventListener('keydown', key)
    const tick = (t: number) => {
      const g = st.current, dt = Math.min(100, t - last); last = t
      // fantasma patrulha; às vezes para e se vira pra cova
      if (g.olha > 0) g.olha -= dt
      else { g.fx += g.fdir * dt * 0.05; if (g.fx > W - 30 || g.fx < 30) g.fdir *= -1; if (Math.random() < dt / 2600 && Math.abs(g.fx - W / 2) < 90) g.olha = 1100 }
      c.fillStyle = '#141024'; c.fillRect(0, 0, W, 200)
      for (let k = 0; k < 30; k++) { c.fillStyle = '#2b2448'; c.fillRect((k * 53) % W, (k * 29) % 60, 1, 1) }
      c.fillStyle = '#e8e2c8'; c.beginPath(); c.arc(250, 24, 10, 0, 7); c.fill()
      c.fillStyle = '#2f4a2a'; c.fillRect(0, 130, W, 70)
      // lápide e cova
      c.fillStyle = '#8c8f9c'; c.fillRect(W / 2 - 14, 84, 28, 46); c.fillRect(W / 2 - 10, 80, 20, 4)
      c.fillStyle = '#3a3c46'; c.font = '700 7px Inter'; c.textAlign = 'center'; c.fillText(f.nome.split(' ')[0].toUpperCase(), W / 2, 104)
      const prof = g.cav / META
      c.fillStyle = '#2a1d16'; c.fillRect(W / 2 - 30, 136, 60, 8 + prof * 44)
      c.fillStyle = '#6e4c34'; c.fillRect(W / 2 + 34, 140 - prof * 14, 24, 6 + prof * 14)
      if (g.cav >= META) { c.fillStyle = '#FBC222'; c.fillRect(W / 2 - 8, 168, 16, 10); c.fillStyle = '#b8862e'; c.fillRect(W / 2 - 8, 172, 16, 2) }
      // fantasma
      const fy = 52 + Math.sin(t / 300) * 4
      c.globalAlpha = 0.85; c.fillStyle = '#eef0ff'
      c.beginPath(); c.arc(g.fx, fy, 11, Math.PI, 0); c.lineTo(g.fx + 11, fy + 16)
      for (let k = 0; k < 4; k++) c.lineTo(g.fx + 11 - (k + 0.5) * 5.5, fy + (k % 2 ? 16 : 12))
      c.lineTo(g.fx - 11, fy + 16); c.fill(); c.globalAlpha = 1
      c.fillStyle = '#141024'
      const ox = g.olha > 0 ? 0 : g.fdir * 3
      c.fillRect(g.fx - 5 + ox, fy - 2, 3, 4); c.fillRect(g.fx + 2 + ox, fy - 2, 3, 4)
      if (g.olha > 0) { c.fillStyle = 'rgba(255,240,150,.13)'; c.beginPath(); c.moveTo(g.fx, fy + 6); c.lineTo(W / 2 - 50, 200); c.lineTo(W / 2 + 50, 200); c.fill() }
      if (t < g.falaAte) { c.fillStyle = '#fff'; c.font = '700 9px Inter'; c.fillText(g.fala, g.fx, fy - 18) }
      // barra de ritmo
      c.fillStyle = '#0c0a16'; c.fillRect(0, 200, W, 88)
      c.fillStyle = '#2b2448'; c.fillRect(24, 226, W - 48, 14)
      c.fillStyle = t < g.flash ? '#9fe8a8' : '#4f8f58'; c.fillRect(24 + (W - 48) * 0.4, 226, (W - 48) * 0.2, 14)
      const pos = (Math.sin(t / 380) + 1) / 2
      c.fillStyle = '#FBC222'; c.fillRect(24 + (W - 48) * pos - 2, 222, 4, 22)
      c.fillStyle = '#cfc8e8'; c.font = '600 9px Inter'
      c.fillText(g.acabou ? 'Pronto.' : g.olha > 0 ? '👁 Ele está olhando. Não cave!' : 'Espaço ou toque quando a pá estiver no verde', W / 2, 262)
      c.fillText(`⛏️ ${g.cav}/${META}   barulho ${'●'.repeat(g.erros)}${'○'.repeat(Math.max(0, 3 - g.erros))}${g.pego ? '   👻 te viu' : ''}`, W / 2, 278)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="am-corpo am-exuma">
      <p className="am-sub">⛏️ Exumação · {item.tipo === 'cafe' ? `pote de ${item.valor} ☕` : itemName(item.ref)} · cave à noite sem o fantasma de {f.nome.split(' ')[0]} ver</p>
      <canvas ref={ref} width={W} height={W} className="am-canvas" onPointerDown={cava} />
      {fim !== null && (
        <div className="am-fim">
          <p>{fim ? '👻 O fantasma te pegou. O bem é seu, mas vem assombrado por 7 dias.' : '🌙 Ninguém viu nada. O bem é seu.'}</p>
          <button className="btn" onClick={() => onFim(fim)}>Levar o bem</button>
        </div>
      )}
    </div>
  )
}
