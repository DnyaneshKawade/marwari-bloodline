-- For admin: when a member last logged in, why somebody is blocked, and private notes about a member.
alter table people add column last_login timestamptz, add column block_reason text not null default '';
-- A login lasts 90 days, so the newest open one tells when it began.
update people p set last_login = s.at from (select person_id, max(expires_at) - interval '90 days' as at from sessions group by 1) s where s.person_id = p.id;

-- In a table of their own, so that no question about a member can bring them along by accident.
create table member_notes (
  id int generated always as identity primary key,
  member_id int not null references people on delete cascade,
  by_id int not null references people,
  note text not null,
  at timestamptz not null default now()
);
create index on member_notes (member_id);
alter table member_notes enable row level security;
