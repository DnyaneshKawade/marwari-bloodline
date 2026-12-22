-- A member logs in with a mobile number or email and a password, with Google, or with both. google_sub is Google's own id for
-- the account; an email address can change hands, so it is never used to find somebody.
do $$ declare c text; begin
  select conname into strict c from pg_constraint where conrelid = 'people'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%password%';
  execute format('alter table people drop constraint %I', c);
end $$;
alter table people add column google_sub text unique, add column email text,
  add column email_verified boolean not null default false,   -- true once Google has confirmed it
  add constraint can_log_in check (case when phone is null then password is null and google_sub is null else password is not null or google_sub is not null end);
create unique index people_email on people (lower(email));

-- Somebody Google has confirmed, who still has to give a mobile number and a place.
create table signups (
  token_hash text primary key,
  google_sub text not null,
  email text not null,
  name text not null,
  expires_at timestamptz not null
);
alter table signups enable row level security;
