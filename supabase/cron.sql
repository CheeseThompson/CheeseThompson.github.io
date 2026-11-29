-- Clay Lanches: fechamento do dia feito pelo servidor (opcional, mas recomendado).
-- 1) Antes: Supabase > Database > Extensions > ative "pg_cron".
-- 2) Depois rode este arquivo no SQL Editor. Sem segredos.
-- A cada 10 minutos o servidor salva o resumo de cada dia já encerrado (faturamento, lucro, ranking, quem mais vendeu),
-- mesmo com o painel fechado. O dia de vendas vai até 6h da manhã (horário de Salvador).

create or replace function public.close_pending_days() returns void
language plpgsql security definer set search_path = public as $$
declare
  st jsonb; t int; localnow timestamp; today date; m int; ended boolean; rec record; summ jsonb;
begin
  select data into st from public.settings where id = 'store';
  st := coalesce(st, '{}'::jsonb);
  t := split_part(coalesce(st->>'to', '23:00'), ':', 1)::int * 60 + split_part(coalesce(st->>'to', '23:00'), ':', 2)::int;
  localnow := now() at time zone 'America/Bahia';
  today := (localnow - interval '6 hours')::date;
  m := extract(hour from localnow)::int * 60 + extract(minute from localnow)::int;
  ended := coalesce(st->>'mode', 'auto') <> 'open' and m >= t;

  for rec in
    select (to_timestamp(s.at / 1000.0) at time zone 'America/Bahia' - interval '6 hours')::date as d
      from public.sales s
     where s.at >= (extract(epoch from now()) * 1000)::bigint - 15::bigint * 86400000
     group by 1
  loop
    if rec.d < today or (rec.d = today and ended) then
      with ln as (
        select coalesce(x->>'by', 'equipe') as u,
               coalesce((x->>'p')::numeric, 0) * (x->>'q')::numeric as v,
               case when (x->>'c') is not null
                    then (coalesce((x->>'p')::numeric, 0) - (x->>'c')::numeric) * (x->>'q')::numeric
                    else 0 end as pr
          from public.sales s, jsonb_array_elements(s.items) x
         where (to_timestamp(s.at / 1000.0) at time zone 'America/Bahia' - interval '6 hours')::date = rec.d
      ), per as (
        select u, sum(v) as tt from ln group by u
      )
      select jsonb_build_object(
        'total',  (select coalesce(sum(s.total), 0) from public.sales s
                    where (to_timestamp(s.at / 1000.0) at time zone 'America/Bahia' - interval '6 hours')::date = rec.d),
        'orders', (select count(*) from public.sales s
                    where (to_timestamp(s.at / 1000.0) at time zone 'America/Bahia' - interval '6 hours')::date = rec.d),
        'profit', (select coalesce(sum(pr), 0) from ln),
        'rank',   coalesce((select jsonb_agg(jsonb_build_object('u', u, 't', tt) order by tt desc) from per), '[]'::jsonb),
        'top',    (select jsonb_build_object('u', u, 't', tt) from per order by tt desc limit 1),
        'auto',   true,
        'at',     (extract(epoch from now()) * 1000)::bigint
      ) into summ;

      if not exists (
        select 1 from public.closings c
         where c.id = rec.d::text
           and (c.data->>'orders')::int = (summ->>'orders')::int
           and abs((c.data->>'total')::numeric - (summ->>'total')::numeric) < 0.005
      ) then
        insert into public.closings (id, data) values (rec.d::text, summ)
        on conflict (id) do update set data = excluded.data;
      end if;
    end if;
  end loop;
end $$;

revoke all on function public.close_pending_days() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('clay-close-days', '*/10 * * * *', $$select public.close_pending_days()$$);
