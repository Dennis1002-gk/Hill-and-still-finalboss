create table public.hs_product_feedback (
  request_id uuid primary key,
  received_on date not null default (timezone('UTC', now())::date),
  goal_fit smallint not null check (goal_fit between 1 and 5),
  satisfaction smallint not null check (satisfaction between 1 and 5)
);

alter table public.hs_product_feedback enable row level security;
revoke all on public.hs_product_feedback from public, anon, authenticated, service_role;
grant select, insert, delete on public.hs_product_feedback to service_role;
create index hs_product_feedback_received_on_idx on public.hs_product_feedback (received_on);

create function public.hs_product_feedback_submit(p_request uuid, p_goal_fit integer, p_satisfaction integer)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  today date := timezone('UTC', now())::date;
  previous public.hs_product_feedback%rowtype;
begin
  if p_request is null or p_goal_fit is null or p_satisfaction is null
     or p_goal_fit not between 1 and 5 or p_satisfaction not between 1 and 5 then
    return 'invalid';
  end if;
  perform pg_advisory_xact_lock(84026, 1);
  select * into previous from public.hs_product_feedback where request_id = p_request;
  if found then
    if (previous.goal_fit, previous.satisfaction) = (p_goal_fit, p_satisfaction) then
      return 'saved';
    end if;
    return 'conflict';
  end if;
  delete from public.hs_product_feedback where received_on < today - 30;
  if (select count(*) from public.hs_product_feedback where received_on = today) >= 1000 then
    return 'limit';
  end if;
  insert into public.hs_product_feedback(request_id, goal_fit, satisfaction)
  values (p_request, p_goal_fit, p_satisfaction);
  return 'saved';
end;
$$;

revoke execute on function public.hs_product_feedback_submit(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.hs_product_feedback_submit(uuid, integer, integer) to service_role;
