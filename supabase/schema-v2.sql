-- Clay Lanches, parte 2: cargos, cardápio editável, status da loja, vendas e fechamento do dia.
-- Rode DEPOIS do schema.sql, em: Supabase > SQL Editor. Sem segredos neste arquivo.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  name text,
  role text not null default 'waiter' check (role in ('owner','waiter'))
);
alter table public.profiles enable row level security;

create or replace function public.is_owner() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where user_id = auth.uid() and role = 'owner')
$$;
grant execute on function public.is_owner() to anon, authenticated;

grant select on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.is_owner());

-- Cardápio: só guarda o que o dono altera ou cria (os itens originais ficam no código).
create table if not exists public.menu_items (
  id text primary key,
  cat text not null,
  name text not null,
  small text not null default '',
  price numeric,
  cost numeric,
  img_url text,
  available boolean not null default true,
  deleted boolean not null default false
);

-- Status da loja e horário (linha id = 'store').
create table if not exists public.settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb
);

-- Contas fechadas (cada linha de item guarda quem lançou) e resumo de cada dia.
create table if not exists public.sales (
  id text primary key,
  at bigint not null,
  mesa int,
  total numeric not null,
  cost numeric not null default 0,
  items jsonb not null,
  closed_by text
);
create table if not exists public.closings (
  id text primary key,                       -- dia, ex.: 2026-11-28
  data jsonb not null default '{}'::jsonb
);

alter table public.menu_items enable row level security;
alter table public.settings enable row level security;
alter table public.sales enable row level security;
alter table public.closings enable row level security;

grant select on public.menu_items, public.settings to anon;
grant select, insert, update, delete on public.menu_items, public.settings, public.sales, public.closings to authenticated;

create policy menu_read on public.menu_items for select to anon, authenticated using (true);
create policy menu_owner on public.menu_items for all to authenticated using (public.is_owner()) with check (public.is_owner());
create policy settings_read on public.settings for select to anon, authenticated using (true);
create policy settings_owner on public.settings for all to authenticated using (public.is_owner()) with check (public.is_owner());
create policy sales_insert on public.sales for insert to authenticated with check (true);
create policy sales_owner on public.sales for all to authenticated using (public.is_owner()) with check (public.is_owner());
create policy closings_owner on public.closings for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- Fotos do cardápio (pasta pública, só o dono envia).
insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict (id) do nothing;
create policy menu_img_read on storage.objects for select to anon, authenticated using (bucket_id = 'menu');
create policy menu_img_owner on storage.objects for all to authenticated
  using (bucket_id = 'menu' and public.is_owner()) with check (bucket_id = 'menu' and public.is_owner());

alter publication supabase_realtime add table public.menu_items, public.settings, public.sales;

-- Depois de criar o usuário do dono (veja o README), torne-o dono:
-- insert into public.profiles (user_id, username, name, role)
-- select id, 'dono', 'Dono', 'owner' from auth.users where email = 'dono@clay-lanches.app';
