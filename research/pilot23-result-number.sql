-- Internal ordering only. The opaque slot remains the withdrawal receipt.
alter table public.hs_pilot23_results
  add column submission_no bigint generated always as identity (start with 1),
  add constraint hs_pilot23_results_submission_no_unique unique (submission_no);
