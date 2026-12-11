-- AirNext · avisos em tempo real (rode uma vez no SQL Editor do Supabase). Pode rodar de novo sem problema.
-- Sem isto o aviso do cliente só chega pela checagem a cada 20 s (o app continua funcionando, só demora mais).

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='pro_requests') then
      alter publication supabase_realtime add table public.pro_requests;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='pro_subscriptions') then
      alter publication supabase_realtime add table public.pro_subscriptions;
    end if;
  end if;
end $$;

-- Garante que o evento de UPDATE leve a linha completa (necessário para o filtro user_id=eq.<id> funcionar).
alter table public.pro_requests replica identity full;
alter table public.pro_subscriptions replica identity full;
