-- Members can block each other and tell admin about a member. The app stores ask for both.
create table blocks (
  person_id int not null references people on delete cascade,
  blocked_id int not null references people on delete cascade,
  at timestamptz not null default now(),
  primary key (person_id, blocked_id),
  check (person_id <> blocked_id)
);
create index on blocks (blocked_id);
alter table blocks enable row level security;

create table member_reports (
  id serial primary key,
  about_id int not null references people on delete cascade,
  person_id int not null references people on delete cascade,
  reason text not null,
  note text not null default '',
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index one_open_member_report on member_reports (about_id, person_id) where open;
alter table member_reports enable row level security;
