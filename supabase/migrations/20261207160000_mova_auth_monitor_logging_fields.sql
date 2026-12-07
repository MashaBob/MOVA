alter table public.mova_auth_attempts
  add column if not exists failure_reason text,
  add column if not exists user_agent text,
  add column if not exists retry_count integer not null default 1;

alter table public.mova_auth_attempts
  drop constraint if exists mova_auth_attempts_failure_reason_check;
alter table public.mova_auth_attempts
  add constraint mova_auth_attempts_failure_reason_check
  check (failure_reason is null or length(failure_reason) <= 500);

alter table public.mova_auth_attempts
  drop constraint if exists mova_auth_attempts_user_agent_check;
alter table public.mova_auth_attempts
  add constraint mova_auth_attempts_user_agent_check
  check (user_agent is null or length(user_agent) <= 1000);

alter table public.mova_auth_attempts
  drop constraint if exists mova_auth_attempts_retry_count_check;
alter table public.mova_auth_attempts
  add constraint mova_auth_attempts_retry_count_check
  check (retry_count >= 1);

create index if not exists mova_auth_attempts_email_time_idx
  on public.mova_auth_attempts (lower(email), attempted_at desc);
create index if not exists mova_auth_attempts_time_idx
  on public.mova_auth_attempts (attempted_at desc);

alter table public.mova_auth_attempts enable row level security;
revoke all on table public.mova_auth_attempts from anon, authenticated;
grant select, insert, update on table public.mova_auth_attempts to service_role;
