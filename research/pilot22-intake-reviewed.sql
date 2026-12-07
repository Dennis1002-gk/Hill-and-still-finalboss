-- Review and apply through an adult-controlled Supabase project only.
-- No existing table changed. New cohort starts closed; do not seed real tokens until approved.
begin;
create table public.hs_pilot22_invites (
 token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
 slot uuid not null unique default gen_random_uuid(),
 arm text not null check (arm in ('A','B','C','D')),
 expires_at timestamptz not null,
 started_at timestamptz,
 revoked boolean not null default false
);
create table public.hs_pilot22_results (
 slot uuid primary key references public.hs_pilot22_invites(slot),
 arm text not null check (arm in ('A','B','C','D')),
 protocol text not null check (protocol='hs-pilot-2.2'),
 notice text not null check (notice='hs-consent-2026-12-07-v1'),
 consent boolean not null check (consent),
 algorithm text not null check (algorithm='2.2.0'),
 catalog text not null check (catalog='fb41016-1040'),
 pre_stress integer not null check (pre_stress between 0 and 10),
 post_stress integer not null check (post_stress between 0 and 10),
 pre_energy integer not null check (pre_energy between 1 and 5),
 post_energy integer not null check (post_energy between 1 and 5),
 goal_achievement integer not null check (goal_achievement between 1 and 5),
 satisfaction integer not null check (satisfaction between 1 and 5),
 elapsed_seconds integer not null check (elapsed_seconds between 120 and 3600),
 exposure text not null check (exposure in ('completed','interrupted','not_listened')),
 interruptions integer not null check (interruptions between 0 and 100),
 submitted_at timestamptz not null default now()
);
alter table public.hs_pilot22_invites enable row level security;
alter table public.hs_pilot22_results enable row level security;
revoke all on public.hs_pilot22_invites,public.hs_pilot22_results from public,anon,authenticated;
grant select,insert,update,delete on public.hs_pilot22_invites,public.hs_pilot22_results to service_role;
create function public.hs_pilot22_start(p_hash text,p_consent boolean,p_notice text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.hs_pilot22_invites%rowtype;
begin
 if p_consent is distinct from true or p_notice is distinct from 'hs-consent-2026-12-07-v1' then raise exception 'Consent required'; end if;
 select * into r from public.hs_pilot22_invites where token_hash=p_hash for update;
 if not found or r.revoked or r.expires_at<=now() or exists(select 1 from public.hs_pilot22_results where slot=r.slot) then raise exception 'Invalid invitation'; end if;
 update public.hs_pilot22_invites set started_at=coalesce(started_at,now()) where slot=r.slot;
 return jsonb_build_object('arm',r.arm,'slot',r.slot);
end $$;
create function public.hs_pilot22_finish(p_hash text,p jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r public.hs_pilot22_invites%rowtype;
begin
 select * into r from public.hs_pilot22_invites where token_hash=p_hash for update;
 if not found or r.revoked then raise exception 'Invalid invitation'; end if;
 if exists(select 1 from public.hs_pilot22_results where slot=r.slot) then return jsonb_build_object('saved',true,'receipt',r.slot::text); end if;
 if r.expires_at<=now() or r.started_at is null or now()-r.started_at<interval '120 seconds' or p->>'arm' is distinct from r.arm or p->>'consent' is distinct from 'true' then raise exception 'Invalid session'; end if;
 insert into public.hs_pilot22_results(slot,arm,protocol,notice,consent,algorithm,catalog,pre_stress,post_stress,pre_energy,post_energy,goal_achievement,satisfaction,elapsed_seconds,exposure,interruptions)
 values(r.slot,r.arm,p->>'protocol',p->>'notice',true,p->>'algorithm',p->>'catalog',(p->>'preStress')::int,(p->>'postStress')::int,(p->>'preEnergy')::int,(p->>'postEnergy')::int,(p->>'goalAchievement')::int,(p->>'satisfaction')::int,(p->>'elapsedSeconds')::int,p->>'exposure',(p->>'interruptions')::int);
 return jsonb_build_object('saved',true,'receipt',r.slot::text);
end $$;
revoke all on function public.hs_pilot22_start(text,boolean,text),public.hs_pilot22_finish(text,jsonb) from public,anon,authenticated;
grant execute on function public.hs_pilot22_start(text,boolean,text),public.hs_pilot22_finish(text,jsonb) to service_role;
commit;
