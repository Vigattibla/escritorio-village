-- Arquivo Morto: lápide de quem saiu + espólio (cartório → partilha → exumação).
-- Espelho da demo: src/data/demo.ts (arquivo). O cliente nunca credita ☕: tudo passa por aqui.
alter table public.coffee_log drop constraint if exists coffee_log_reason_check;
alter table public.coffee_log add constraint coffee_log_reason_check
  check (reason in ('dia','boasvindas','fase','meta','compra','aposta','premio','bilhete','bolao','troca','bingo','poder','coringa','mesada','casa','torneio','presente','desafio','espolio'));

-- ---------- tabelas ----------
create table if not exists public.falecidos (
  id uuid primary key default gen_random_uuid(),
  antigo uuid,
  nome text not null check (length(nome) between 1 and 60),
  role text not null default '',
  dept text,
  avatar jsonb,
  photo text,
  entrou timestamptz,
  saiu timestamptz not null default now(),
  epitafio text not null default '' check (length(epitafio) <= 120),
  espolio_fim timestamptz,
  resolvido boolean not null default false,
  manual boolean not null default false,
  criado_por uuid references public.profiles(id) on delete set null
);
-- perguntas do cartório com a resposta certa: ninguém lê direto, só pelas funções
create table if not exists public.falecidos_quiz (
  falecido uuid primary key references public.falecidos(id) on delete cascade,
  quiz jsonb not null
);
create table if not exists public.cartorio (
  falecido uuid not null references public.falecidos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  aprovado boolean not null default false,
  tentou_dia text not null,
  primary key (falecido, user_id)
);
create table if not exists public.espolio_itens (
  id uuid primary key default gen_random_uuid(),
  falecido uuid not null references public.falecidos(id) on delete cascade,
  tipo text not null check (tipo in ('cafe', 'item')),
  ref text not null,
  valor int not null check (valor >= 0),
  lances int not null default 0,
  vencedor uuid references public.profiles(id) on delete set null,
  lance int,
  assombrado boolean,
  exumado_em timestamptz
);
create index if not exists espolio_itens_falecido_idx on public.espolio_itens(falecido);
create table if not exists public.espolio_lances (
  item uuid not null references public.espolio_itens(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  valor int not null check (valor > 0),
  created_at timestamptz not null default now(),
  primary key (item, user_id)
);
create table if not exists public.homenagens (
  id uuid primary key default gen_random_uuid(),
  falecido uuid not null references public.falecidos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  tipo text not null check (tipo in ('vela', 'flor', 'livro')),
  texto text not null default '' check (length(texto) <= 280),
  dia text not null,
  created_at timestamptz not null default now(),
  unique (falecido, user_id, tipo, dia)
);

alter table public.falecidos enable row level security;
alter table public.falecidos_quiz enable row level security;
alter table public.cartorio enable row level security;
alter table public.espolio_itens enable row level security;
alter table public.espolio_lances enable row level security;
alter table public.homenagens enable row level security;
revoke all on public.falecidos, public.falecidos_quiz, public.cartorio, public.espolio_itens, public.espolio_lances, public.homenagens from anon;
revoke insert, update, delete, truncate on public.falecidos, public.cartorio, public.espolio_itens, public.espolio_lances, public.homenagens from authenticated;
revoke all on public.falecidos_quiz from authenticated;
grant select on public.falecidos, public.cartorio, public.espolio_itens, public.espolio_lances, public.homenagens to authenticated;
drop policy if exists "arquivo: ver" on public.falecidos;
create policy "arquivo: ver" on public.falecidos for select to authenticated using (true);
drop policy if exists "arquivo: espolio" on public.espolio_itens;
create policy "arquivo: espolio" on public.espolio_itens for select to authenticated using (true);
drop policy if exists "arquivo: homenagens" on public.homenagens;
create policy "arquivo: homenagens" on public.homenagens for select to authenticated using (true);
drop policy if exists "arquivo: meu cartorio" on public.cartorio;
create policy "arquivo: meu cartorio" on public.cartorio for select to authenticated using (user_id = auth.uid());
drop policy if exists "arquivo: meu lance" on public.espolio_lances;
create policy "arquivo: meu lance" on public.espolio_lances for select to authenticated using (user_id = auth.uid());

-- ---------- partilha: fecha os espólios vencidos (maior lance leva; empate = quem deu primeiro; os outros recebem de volta) ----------
create or replace function public.am_resolver() returns void
language plpgsql security definer set search_path = public as $$
declare f record; it record; w record;
begin
  for f in select id from public.falecidos where not resolvido and espolio_fim is not null and espolio_fim <= now() for update skip locked loop
    for it in select id from public.espolio_itens where falecido = f.id loop
      select user_id, valor into w from public.espolio_lances where item = it.id order by valor desc, created_at asc limit 1;
      if found then
        update public.espolio_itens set vencedor = w.user_id, lance = w.valor where id = it.id;
        insert into public.coffee_log (user_id, amount, reason, ref)
          select user_id, valor, 'espolio', 'd:' || it.id from public.espolio_lances where item = it.id and user_id <> w.user_id
          on conflict do nothing;
      end if;
    end loop;
    update public.falecidos set resolvido = true where id = f.id;
  end loop;
end $$;
revoke all on function public.am_resolver() from public, anon, authenticated;

-- ---------- estado do cemitério ----------
create or replace function public.am_estado() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Entre de novo.'; end if;
  perform public.am_resolver();
  return jsonb_build_object(
    'falecidos', coalesce((select jsonb_agg(to_jsonb(f) - 'criado_por' order by f.saiu) from public.falecidos f), '[]'::jsonb),
    'homenagens', coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at desc) from (select * from public.homenagens order by created_at desc limit 300) h), '[]'::jsonb),
    'itens', coalesce((select jsonb_agg(to_jsonb(i) || jsonb_build_object('meu', (select l.valor from public.espolio_lances l where l.item = i.id and l.user_id = me))) from public.espolio_itens i), '[]'::jsonb),
    'cartorio', coalesce((select jsonb_agg(to_jsonb(c)) from public.cartorio c where c.user_id = me), '[]'::jsonb),
    'hoje', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD')
  );
end $$;
revoke all on function public.am_estado() from public, anon;
grant execute on function public.am_estado() to authenticated;

-- ---------- adm: aposenta (foto do perfil + espólio + perguntas) e depois apaga a conta como sempre ----------
create or replace function public.am_aposentar(p_target uuid, p_heir uuid, p_epitafio text, p_quiz jsonb) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); p public.profiles%rowtype; fid uuid; saldo int; q jsonb;
begin
  if not public.is_admin(me) then raise exception 'Só o adm aposenta.'; end if;
  select * into p from public.profiles where id = p_target;
  if not found then raise exception 'Conta não encontrada.'; end if;
  if jsonb_typeof(p_quiz) is distinct from 'array' or jsonb_array_length(p_quiz) < 2 or jsonb_array_length(p_quiz) > 6 then
    raise exception 'O cartório precisa de 2 a 6 perguntas.';
  end if;
  for q in select * from jsonb_array_elements(p_quiz) loop
    if jsonb_typeof(q->'opcoes') is distinct from 'array' or jsonb_array_length(q->'opcoes') < 2
      or (q->>'certa')::int not between 0 and jsonb_array_length(q->'opcoes') - 1 then
      raise exception 'Pergunta do cartório mal formada.';
    end if;
  end loop;
  perform pg_advisory_xact_lock(hashtext('coffee:' || p_target));
  insert into public.falecidos (antigo, nome, role, dept, avatar, photo, entrou, epitafio, espolio_fim, criado_por)
    values (p.id, left(coalesce(nullif(p.name, ''), 'Sem nome'), 60), p.role, p.dept, p.avatar, p.photo, p.created_at,
            left(coalesce(p_epitafio, ''), 120), now() + interval '3 days', me)
    returning id into fid;
  insert into public.falecidos_quiz (falecido, quiz) values (fid, p_quiz);
  select coalesce(sum(amount), 0)::int into saldo from public.coffee_log where user_id = p_target;
  if saldo > 0 then insert into public.espolio_itens (falecido, tipo, ref, valor) values (fid, 'cafe', 'cafe', saldo); end if;
  insert into public.espolio_itens (falecido, tipo, ref, valor)
    select fid, 'item', c.ref, coalesce(s.price, 1)
    from (select distinct ref from public.coffee_log where user_id = p_target and reason = 'compra') c
    left join public.shop_items s on s.id = c.ref;
  perform public.admin_delete_user(p_target, p_heir);
  insert into public.messages (id, channel, sender_id, body)
    values (gen_random_uuid(), 'geral', me, '🪦 ' || p.name || ' foi para o Arquivo Morto. O espólio fica aberto por 3 dias: passe no cartório.');
  return fid;
end $$;
revoke all on function public.am_aposentar(uuid, uuid, text, jsonb) from public, anon;
grant execute on function public.am_aposentar(uuid, uuid, text, jsonb) to authenticated;

-- adm: lápide feita à mão (quem já foi apagado antes): sem espólio, sem cartório
create or replace function public.am_lapide(p_nome text, p_role text, p_dept text, p_avatar jsonb, p_photo text, p_epitafio text, p_entrou timestamptz, p_saiu timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if not public.is_admin(auth.uid()) then raise exception 'Só o adm faz lápide.'; end if;
  if length(trim(coalesce(p_nome, ''))) < 1 then raise exception 'Falta o nome.'; end if;
  insert into public.falecidos (nome, role, dept, avatar, photo, entrou, saiu, epitafio, resolvido, manual, criado_por)
    values (left(trim(p_nome), 60), left(coalesce(p_role, ''), 40), p_dept, p_avatar, nullif(p_photo, ''), p_entrou, coalesce(p_saiu, now()),
            left(coalesce(p_epitafio, ''), 120), true, true, auth.uid())
    returning id into fid;
  return fid;
end $$;
revoke all on function public.am_lapide(text, text, text, jsonb, text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.am_lapide(text, text, text, jsonb, text, text, timestamptz, timestamptz) to authenticated;

-- adm: tira a lápide (devolve os lances de espólio ainda aberto)
create or replace function public.am_apagar(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'Só o adm tira lápide.'; end if;
  insert into public.coffee_log (user_id, amount, reason, ref)
    select l.user_id, l.valor, 'espolio', 'd:' || l.item from public.espolio_lances l join public.espolio_itens i on i.id = l.item
    join public.falecidos f on f.id = i.falecido where f.id = p_id and not f.resolvido
    on conflict do nothing;
  delete from public.falecidos where id = p_id;
end $$;
revoke all on function public.am_apagar(uuid) from public, anon;
grant execute on function public.am_apagar(uuid) to authenticated;

-- ---------- vela, flor (1 por dia, grátis) e livro de condolências ----------
create or replace function public.am_homenagear(p_falecido uuid, p_tipo text, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); txt text := left(trim(coalesce(p_texto, '')), 280);
begin
  if me is null then raise exception 'Entre de novo.'; end if;
  if p_tipo not in ('vela', 'flor', 'livro') then raise exception 'Homenagem inválida.'; end if;
  if p_tipo = 'livro' and length(txt) < 2 then raise exception 'Escreva alguma coisa no livro.'; end if;
  if not exists (select 1 from public.falecidos where id = p_falecido) then raise exception 'Lápide não encontrada.'; end if;
  insert into public.homenagens (falecido, user_id, tipo, texto, dia)
    values (p_falecido, me, p_tipo, case when p_tipo = 'livro' then txt else '' end, to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'))
    on conflict do nothing;
  if not found then raise exception 'Você já deixou % hoje. Volte amanhã.', case p_tipo when 'vela' then 'uma vela' when 'flor' then 'uma flor' else 'um recado' end; end if;
end $$;
revoke all on function public.am_homenagear(uuid, text, text) from public, anon;
grant execute on function public.am_homenagear(uuid, text, text) to authenticated;

-- ---------- cartório: perguntas sem resposta; 1 tentativa por dia ----------
create or replace function public.am_perguntas(p_falecido uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); f public.falecidos%rowtype; c public.cartorio%rowtype; hoje text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD');
begin
  select * into f from public.falecidos where id = p_falecido;
  if not found then raise exception 'Lápide não encontrada.'; end if;
  if f.espolio_fim is null or f.espolio_fim <= now() then raise exception 'O espólio já fechou.'; end if;
  select * into c from public.cartorio where falecido = p_falecido and user_id = me;
  if found and c.aprovado then raise exception 'Você já foi deferido. Vá para a partilha.'; end if;
  if found and c.tentou_dia = hoje then raise exception 'INDEFERIDO. O cartório só reabre amanhã.'; end if;
  return (select jsonb_agg(jsonb_build_object('texto', e.q->'texto', 'opcoes', e.q->'opcoes') order by e.n)
          from public.falecidos_quiz z, jsonb_array_elements(z.quiz) with ordinality as e(q, n) where z.falecido = p_falecido);
end $$;
revoke all on function public.am_perguntas(uuid) from public, anon;
grant execute on function public.am_perguntas(uuid) to authenticated;

create or replace function public.am_responder(p_falecido uuid, p_resp jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); f public.falecidos%rowtype; c public.cartorio%rowtype; quiz jsonb; certas int; total int; ok boolean;
  hoje text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD');
begin
  if me is null then raise exception 'Entre de novo.'; end if;
  perform pg_advisory_xact_lock(hashtext('cartorio:' || me));
  select * into f from public.falecidos where id = p_falecido;
  if not found or f.espolio_fim is null or f.espolio_fim <= now() then raise exception 'O espólio já fechou.'; end if;
  select * into c from public.cartorio where falecido = p_falecido and user_id = me;
  if found and c.aprovado then return jsonb_build_object('aprovado', true); end if;
  if found and c.tentou_dia = hoje then raise exception 'INDEFERIDO. O cartório só reabre amanhã.'; end if;
  select z.quiz into quiz from public.falecidos_quiz z where z.falecido = p_falecido;
  total := jsonb_array_length(quiz);
  select count(*) into certas from jsonb_array_elements(quiz) with ordinality as e(q, n)
    where (p_resp->>(n::int - 1)) is not null and (p_resp->>(n::int - 1))::int = (e.q->>'certa')::int;
  ok := certas = total;
  insert into public.cartorio (falecido, user_id, aprovado, tentou_dia) values (p_falecido, me, ok, hoje)
    on conflict (falecido, user_id) do update set aprovado = excluded.aprovado, tentou_dia = excluded.tentou_dia;
  return jsonb_build_object('aprovado', ok, 'certas', certas, 'total', total);
end $$;
revoke all on function public.am_responder(uuid, jsonb) from public, anon;
grant execute on function public.am_responder(uuid, jsonb) to authenticated;

-- ---------- partilha: 1 lance fechado por item; o ☕ sai na hora e volta se perder ----------
create or replace function public.am_lance(p_item uuid, p_valor int) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); it public.espolio_itens%rowtype; f public.falecidos%rowtype; saldo int;
begin
  if me is null then raise exception 'Entre de novo.'; end if;
  perform pg_advisory_xact_lock(hashtext('coffee:' || me));
  select * into it from public.espolio_itens where id = p_item;
  if not found then raise exception 'Esse bem não existe.'; end if;
  select * into f from public.falecidos where id = it.falecido;
  if f.espolio_fim is null or f.espolio_fim <= now() then raise exception 'O espólio já fechou.'; end if;
  if not exists (select 1 from public.cartorio where falecido = f.id and user_id = me and aprovado) then raise exception 'Passe no cartório primeiro.'; end if;
  if p_valor is null or p_valor < 1 or p_valor > 9999 then raise exception 'O lance vai de 1 a 9999 cafezinhos.'; end if;
  if exists (select 1 from public.espolio_lances where item = p_item and user_id = me) then raise exception 'Você já deu o seu lance nesse bem.'; end if;
  if it.tipo = 'item' and exists (select 1 from public.coffee_log where user_id = me and reason = 'compra' and ref = it.ref) then raise exception 'Você já tem esse item.'; end if;
  select coalesce(sum(amount), 0)::int into saldo from public.coffee_log where user_id = me;
  if saldo < p_valor then raise exception 'Faltam % cafezinhos.', p_valor - saldo; end if;
  insert into public.espolio_lances (item, user_id, valor) values (p_item, me, p_valor);
  insert into public.coffee_log (user_id, amount, reason, ref) values (me, -p_valor, 'espolio', 'l:' || p_item);
  update public.espolio_itens set lances = lances + 1 where id = p_item;
end $$;
revoke all on function public.am_lance(uuid, int) from public, anon;
grant execute on function public.am_lance(uuid, int) to authenticated;

-- ---------- exumação: quem venceu cava e leva (assombrado = o fantasma pegou) ----------
create or replace function public.am_exumar(p_item uuid, p_assombrado boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); it public.espolio_itens%rowtype; nome text;
begin
  if me is null then raise exception 'Entre de novo.'; end if;
  perform public.am_resolver();
  perform pg_advisory_xact_lock(hashtext('coffee:' || me));
  select * into it from public.espolio_itens where id = p_item for update;
  if not found or it.vencedor is distinct from me then raise exception 'Esse bem não é seu.'; end if;
  if it.exumado_em is not null then raise exception 'Esse bem já foi desenterrado.'; end if;
  update public.espolio_itens set exumado_em = now(), assombrado = coalesce(p_assombrado, false) where id = p_item;
  if it.tipo = 'item' then
    insert into public.coffee_log (user_id, amount, reason, ref) values (me, 0, 'compra', it.ref) on conflict do nothing;
  else
    insert into public.coffee_log (user_id, amount, reason, ref) values (me, it.valor, 'espolio', 'x:' || p_item) on conflict do nothing;
  end if;
  select f.nome into nome from public.falecidos f where f.id = it.falecido;
  insert into public.messages (id, channel, sender_id, body)
    values (gen_random_uuid(), 'geral', me, '⛏️ Desenterrou um bem de ' || nome || case when coalesce(p_assombrado, false) then '… e veio assombrado 👻' else '.' end);
end $$;
revoke all on function public.am_exumar(uuid, boolean) from public, anon;
grant execute on function public.am_exumar(uuid, boolean) to authenticated;

-- adm: encerra a partilha antes dos 3 dias (resolve na hora)
create or replace function public.am_fechar(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'Só o adm encerra a partilha.'; end if;
  update public.falecidos set espolio_fim = now() where id = p_id and not resolvido and espolio_fim > now();
  perform public.am_resolver();
end $$;
revoke all on function public.am_fechar(uuid) from public, anon;
grant execute on function public.am_fechar(uuid) to authenticated;
