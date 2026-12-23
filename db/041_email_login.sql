-- Login with a code sent by email, next to Google. Somebody whose email was confirmed this way needs no password.
alter table people drop constraint can_log_in,
  add constraint can_log_in check (case when phone is null then password is null and google_sub is null else password is not null or google_sub is not null or (email is not null and email_verified) end),
  -- Accounts now open without admin, so admin has not spoken to their owners. Those approved so far count as checked.
  add column phone_checked boolean not null default false;
update people set phone_checked = true where phone is not null and status = 'active';
alter table signups alter column google_sub drop not null;
create table login_codes (
  token_hash text primary key,
  email text not null,
  code_hash text not null,
  -- Set when a member who is logged in adds this email to their account.
  person_id int references people on delete cascade,
  next text not null default '/',
  tries int not null default 0,
  expires_at timestamptz not null
);
alter table login_codes enable row level security;
