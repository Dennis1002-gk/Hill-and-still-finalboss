-- Shared-link enrollment. No participant rows or preset invitations are created here.
create table public.hs_pilot23_shared_allocations (
  position integer primary key check (position > 0),
  slot uuid not null unique references public.hs_pilot23_invites(slot),
  attempt_id uuid not null
);

alter table public.hs_pilot23_shared_allocations enable row level security;
revoke all on public.hs_pilot23_shared_allocations from public, anon, authenticated, service_role;
grant select, insert on public.hs_pilot23_shared_allocations to service_role;

create function public.hs_pilot23_enroll_shared(
  p_hash text, p_consent boolean, p_notice text, p_capacity integer, p_attempt uuid
) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  existing public.hs_pilot23_invites%rowtype;
  original_attempt uuid;
  take_position integer;
  block_first integer;
  drawn_arm text;
  allocated_slot uuid;
begin
  if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_attempt is null
     or p_consent is distinct from true or p_notice is distinct from 'hs-consent-2026-12-07-v1'
     or p_capacity is null or p_capacity < 4 or p_capacity > 400 or p_capacity % 4 <> 0 then
    raise exception 'Invalid enrollment';
  end if;

  -- Serialize allocation, including same-browser retries and the block boundary.
  perform pg_advisory_xact_lock(23023, 4);
  select i.* into existing
  from public.hs_pilot23_invites i
  join public.hs_pilot23_shared_allocations a on a.slot = i.slot
  where i.token_hash = p_hash;
  if found then
    if existing.revoked or existing.expires_at <= now() then
      raise exception 'Session unavailable';
    end if;
    if exists (select 1 from public.hs_pilot23_results where slot = existing.slot) then
      return jsonb_build_object('completed', true, 'receipt', existing.slot::text);
    end if;
    select attempt_id into original_attempt from public.hs_pilot23_shared_allocations where slot = existing.slot;
    if original_attempt is distinct from p_attempt then
      return jsonb_build_object('interrupted', true);
    end if;
    return jsonb_build_object('arm', existing.arm, 'slot', existing.slot);
  end if;

  select coalesce(max(position), 0) + 1 into take_position
  from public.hs_pilot23_shared_allocations;
  if take_position > p_capacity then
    return jsonb_build_object('full', true);
  end if;
  block_first := take_position - ((take_position - 1) % 4);

  select candidate.arm into drawn_arm
  from (values ('A'), ('B'), ('C'), ('D')) candidate(arm)
  where not exists (
    select 1
    from public.hs_pilot23_shared_allocations a
    join public.hs_pilot23_invites i on i.slot = a.slot
    where a.position >= block_first and i.arm = candidate.arm
  )
  order by random()
  limit 1;

  insert into public.hs_pilot23_invites(token_hash, arm, expires_at, started_at)
  values (p_hash, drawn_arm, now() + interval '14 days', now())
  returning slot into allocated_slot;
  insert into public.hs_pilot23_shared_allocations(position, slot, attempt_id)
  values (take_position, allocated_slot, p_attempt);
  return jsonb_build_object('arm', drawn_arm, 'slot', allocated_slot);
end;
$$;

revoke execute on function public.hs_pilot23_enroll_shared(text, boolean, text, integer, uuid)
  from public, anon, authenticated;
grant execute on function public.hs_pilot23_enroll_shared(text, boolean, text, integer, uuid)
  to service_role;

create function public.hs_pilot23_finish_shared(p_hash text, p_attempt uuid, p jsonb)
returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (
    select 1 from public.hs_pilot23_shared_allocations a
    join public.hs_pilot23_invites i on i.slot = a.slot
    where i.token_hash = p_hash and a.attempt_id = p_attempt
  ) then
    raise exception 'Session unavailable';
  end if;
  return public.hs_pilot23_finish(p_hash, p);
end;
$$;

revoke execute on function public.hs_pilot23_finish_shared(text, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.hs_pilot23_finish_shared(text, uuid, jsonb)
  to service_role;
