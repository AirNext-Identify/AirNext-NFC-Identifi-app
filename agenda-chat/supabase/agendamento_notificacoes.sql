-- Notificação do sininho (e gancho para o push) em agendamento NOVO e CANCELADO.
-- Rode no SQL Editor do Supabase. Pode ser executado de novo sem problema.

create or replace function public.notificar_agendamento() returns trigger
language plpgsql security definer set search_path = public as $$
declare dono uuid; tit text; msg text; quando text;
begin
  select user_id into dono from public.products where id = new.product_id;
  if dono is null then return new; end if;

  if tg_op = 'INSERT' then
    tit := 'Novo agendamento';
  elsif tg_op = 'UPDATE' and new.status::text = 'cancelado' and old.status::text is distinct from 'cancelado' then
    tit := 'Agendamento cancelado';
  else
    return new;
  end if;

  -- Se já existe outro gatilho criando o aviso de novo agendamento, não duplica.
  if tit = 'Novo agendamento' and exists (
    select 1 from public.admin_notifications
    where user_id = dono and title = tit and sent_at > now() - interval '15 seconds'
  ) then return new; end if;

  quando := to_char(new.inicio at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24:MI');
  msg := coalesce(nullif(new.nome::text, ''), 'Um cliente')
      || case when tit = 'Novo agendamento' then ' agendou' else ' cancelou' end
      || coalesce(': ' || nullif(new.servicos::text, ''), '') || ' · ' || quando;

  -- Nunca derruba o agendamento/cancelamento se o aviso falhar (ex.: regra da tabela).
  begin
    insert into public.admin_notifications (user_id, product_id, title, message, channel, sent_at, status, trigger)
    values (dono, new.product_id, tit, msg, 'Painel', now(), 'Enviado', 'agendamento');
  exception when others then
    raise warning 'notificar_agendamento: %', sqlerrm;
  end;
  return new;
end $$;

-- Nome começa com "zz_" para rodar depois de qualquer gatilho antigo (a checagem acima evita o aviso duplicado).
drop trigger if exists zz_agendamento_notifica on public.agendamentos;
create trigger zz_agendamento_notifica after insert or update of status on public.agendamentos
  for each row execute function public.notificar_agendamento();

-- Tempo real: o painel só recebe na hora se as tabelas estiverem na publicação do Supabase.
do $$ begin
  begin alter publication supabase_realtime add table public.agendamentos; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.admin_notifications; exception when duplicate_object then null; end;
end $$;
