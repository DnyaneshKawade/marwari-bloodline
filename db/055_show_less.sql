-- Posts a member wants to see less of. The horse goes from the feed, its farm stands lower. Nobody is told.
create table show_less (
  person_id int not null references people on delete cascade,
  horse_id int not null references horses on delete cascade,
  farm_id int not null references people on delete cascade,
  kind text not null,
  at timestamptz not null default now(),
  primary key (person_id, horse_id)
);
create index on show_less (horse_id);
create index on show_less (farm_id);
alter table show_less enable row level security;
