-- Clay Lanches: tabelas e regras de acesso (Supabase / Postgres).
-- Rode uma vez em: Supabase > SQL Editor.
-- Este arquivo NÃO contém segredos. Pode ficar no repositório.

create table if not exists public.calls (
  id text primary key,                                   -- ex.: mesa-5-garcom
  mesa int not null check (mesa between 1 and 99),
  tipo text not null check (tipo in ('garcom','conta')),
  status text not null default 'aguardando' check (status in ('aguardando','aceito')),
  at bigint not null,
  "acceptedAt" bigint,
  check (id = 'mesa-' || mesa || '-' || tipo)
);

create table if not exists public.tables (
  id text primary key,                                   -- ex.: mesa-5
  items jsonb not null default '[]'::jsonb,
  at bigint not null
);

alter table public.calls enable row level security;
alter table public.tables enable row level security;

grant select, insert, delete on public.calls to anon;
grant select, insert, update, delete on public.calls to authenticated;
grant select, insert, update, delete on public.tables to authenticated;

-- Clientes (sem login): veem os chamados, criam um chamado e cancelam enquanto aguarda.
create policy calls_read on public.calls for select to anon, authenticated using (true);
create policy calls_insert on public.calls for insert to anon with check (status = 'aguardando');
create policy calls_cancel on public.calls for delete to anon using (status = 'aguardando');

-- Equipe (com login): controle total.
create policy calls_staff on public.calls for all to authenticated using (true) with check (true);
create policy tables_staff on public.tables for all to authenticated using (true) with check (true);

-- Atualização em tempo real.
alter publication supabase_realtime add table public.calls, public.tables;
