-- A mare owner asks the owner of a stallion for a covering. The covering itself is written into "coverings" once it has happened.
create table covering_requests (
  id serial primary key,
  mare_id int not null references horses on delete cascade,
  stallion_id int not null references horses on delete cascade,
  by_id int not null references people on delete cascade, -- the owner of the mare
  wanted_on date,
  note text not null default '',
  share_phone boolean not null default false, -- the stallion owner may see the number of the mare owner
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  reply text not null default '',
  reply_phone boolean not null default false, -- and the other way round
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index covering_requests_one on covering_requests (mare_id, stallion_id) where status = 'pending';
create index on covering_requests (stallion_id);
create index on covering_requests (by_id, created_at desc);
alter table covering_requests enable row level security;
