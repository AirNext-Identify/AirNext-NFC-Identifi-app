-- Código de agendamento + consulta/cancelamento pela página pública.
-- Rode no SQL Editor do Supabase. Se product_id não for uuid, ajuste o tipo de p_product.

alter table public.agendamentos add column if not exists codigo text;

create or replace function public.gerar_codigo_agendamento() returns text
language plpgsql as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sem 0/O/1/I
  b bytea; c text; i int;
begin
  loop
    b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    c := '';
    for i in 0..7 loop c := c || substr(alfabeto, 1 + (get_byte(b, i) % 32), 1); end loop;
    exit when not exists (select 1 from public.agendamentos where codigo = c);
  end loop;
  return c;
end $$;

-- códigos para os agendamentos que já existem
update public.agendamentos set codigo = public.gerar_codigo_agendamento() where codigo is null;

create unique index if not exists agendamentos_codigo_uidx on public.agendamentos (codigo);

create or replace function public.trg_agendamento_codigo() returns trigger
language plpgsql as $$
begin
  if new.codigo is null then new.codigo := public.gerar_codigo_agendamento(); end if;
  return new;
end $$;

drop trigger if exists agendamento_codigo on public.agendamentos;
create trigger agendamento_codigo before insert on public.agendamentos
  for each row execute function public.trg_agendamento_codigo();

-- Consulta: só devolve dados do agendamento (sem telefone/observações).
create or replace function public.consultar_agendamento(p_product uuid, p_codigo text)
returns table (codigo text, inicio timestamptz, fim timestamptz, servicos text, profissional text, status text, nome text)
language sql security definer set search_path = public stable as $$
  select a.codigo, a.inicio::timestamptz, a.fim::timestamptz, a.servicos::text, a.profissional::text, a.status::text, a.nome::text
  from public.agendamentos a
  where a.product_id = p_product
    and a.codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'))
  limit 1;
$$;

-- Cancelamento pelo cliente: só pendente/confirmado e que ainda não começou.
create or replace function public.cancelar_agendamento(p_product uuid, p_codigo text)
returns text language plpgsql security definer set search_path = public as $$
declare a record; c text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  select * into a from public.agendamentos where product_id = p_product and codigo = c for update;
  if not found then return 'NAO_ENCONTRADO'; end if;
  if a.status::text not in ('pendente', 'confirmado') then return 'JA_ENCERRADO'; end if;
  if a.inicio <= now() then return 'PASSOU'; end if;
  update public.agendamentos set status = 'cancelado', visto = false where id = a.id;  -- visto=false: aparece como novidade no painel
  return 'OK';
end $$;

-- Pega o código logo após agendar (caso criar_agendamento não o devolva).
create or replace function public.codigo_do_agendamento(p_product uuid, p_telefone text, p_inicio timestamptz)
returns text language sql security definer set search_path = public stable as $$
  select a.codigo from public.agendamentos a
  where a.product_id = p_product and a.inicio = p_inicio
    and regexp_replace(a.telefone, '\D', '', 'g') = regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g')
    and a.status::text in ('pendente', 'confirmado')
  order by a.id desc limit 1;
$$;

grant execute on function public.consultar_agendamento(uuid, text) to anon, authenticated;
grant execute on function public.cancelar_agendamento(uuid, text) to anon, authenticated;
grant execute on function public.codigo_do_agendamento(uuid, text, timestamptz) to anon, authenticated;
