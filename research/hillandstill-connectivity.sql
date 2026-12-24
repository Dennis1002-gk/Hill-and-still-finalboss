-- Readiness checks schema access without reading participant rows.
create or replace function public.hs_database_ready()
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select pg_catalog.to_regclass('public.hs_pilot23_results') is not null;
$$;

revoke all on function public.hs_database_ready() from public, anon, authenticated;
grant execute on function public.hs_database_ready() to anon;
notify pgrst, 'reload schema';
