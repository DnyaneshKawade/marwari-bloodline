-- A short notice of admin on top of the site, from one day to another. Without a state it is for everybody.
create table notices (
  id int generated always as identity primary key,
  body jsonb not null check (body ? 'en' and body ? 'hi'),
  state text,
  from_day date not null,
  to_day date not null,
  created_at timestamptz not null default now(),
  check (from_day <= to_day)
);
create index on notices (to_day);
-- A member who closed a notice does not see it again, on any phone.
create table closed_notices (
  notice_id int not null references notices on delete cascade,
  person_id int not null references people on delete cascade,
  primary key (notice_id, person_id)
);
create index on closed_notices (person_id);
alter table notices enable row level security;
alter table closed_notices enable row level security;
