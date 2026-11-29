-- Clay Lanches, parte 3: pedidos pelo celular, cozinha, estoque, códigos das mesas, relógio do servidor.
-- Rode DEPOIS do schema.sql e do schema-v2.sql, em: Supabase > SQL Editor. Sem segredos neste arquivo.

-- 1) Novo cargo: cozinha
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('owner','waiter','kitchen'));

-- 2) Estoque (vazio = item sem controle de estoque)
alter table public.menu_items add column if not exists stock numeric;

create or replace function public.adjust_stock(item text, delta numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.menu_items
     set stock = greatest(0, stock + delta),
         available = case when greatest(0, stock + delta) = 0 then false else available end
   where id = item and stock is not null;
end $$;
revoke all on function public.adjust_stock(text, numeric) from public, anon;
grant execute on function public.adjust_stock(text, numeric) to authenticated;

-- 3) Relógio do servidor (o site usa para o cronômetro dos chamados)
create or replace function public.server_now() returns bigint
language sql stable as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint $$;
grant execute on function public.server_now() to anon, authenticated;

-- 4) Códigos das mesas (só o dono vê). Mesa sem código continua aceitando chamados sem código.
create table if not exists public.mesa_codes (
  id text primary key,                       -- ex.: mesa-5
  mesa int not null unique check (mesa between 1 and 99),
  code text not null
);
alter table public.mesa_codes enable row level security;
grant select, insert, update, delete on public.mesa_codes to authenticated;
create policy mesa_codes_owner on public.mesa_codes for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

alter table public.calls add column if not exists code text;

-- 5) Pedidos feitos pelo cliente (e envios do garçom para a cozinha)
create table if not exists public.orders (
  id text primary key,
  mesa int not null check (mesa between 1 and 99),
  at bigint not null,
  items jsonb not null,
  note text not null default '',
  status text not null default 'novo' check (status in ('novo','confirmado','pronto','entregue','recusado')),
  src text not null default 'cliente' check (src in ('cliente','garcom')),
  code text,
  "by" text,
  "doneAt" bigint
);
alter table public.orders enable row level security;
grant select, insert, delete on public.orders to anon;
grant select, insert, update, delete on public.orders to authenticated;

create policy orders_read on public.orders for select to anon, authenticated using (true);
create policy orders_client_insert on public.orders for insert to anon with check (status = 'novo' and src = 'cliente');
create policy orders_client_cancel on public.orders for delete to anon using (status = 'novo');
create policy orders_staff on public.orders for all to authenticated using (true) with check (true);

-- 6) Confere o código da mesa em chamados e pedidos feitos pelo cliente.
create or replace function public.check_mesa_code() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is not null then          -- equipe logada não precisa de código
    new.code := null;
    return new;
  end if;
  select code into c from public.mesa_codes where mesa = new.mesa;
  if c is not null and (new.code is null or new.code <> c) then
    raise exception 'codigo_invalido';
  end if;
  new.code := null;                        -- o código nunca fica gravado
  return new;
end $$;

drop trigger if exists calls_code on public.calls;
create trigger calls_code before insert on public.calls for each row execute function public.check_mesa_code();
drop trigger if exists orders_code on public.orders;
create trigger orders_code before insert on public.orders for each row execute function public.check_mesa_code();

alter publication supabase_realtime add table public.orders;
