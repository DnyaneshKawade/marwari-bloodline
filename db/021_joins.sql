-- Two entries of the same horse become one. The entry that goes is removed, and this row keeps all that is needed to bring it back for 30 days.
create table joins (
  id serial primary key,
  gone_id int not null,               -- its public ID keeps leading to the horse
  gone_name text not null,
  kept_id int not null references horses on delete cascade, -- follows when that horse is joined into another one
  into_id int not null,               -- where it went at first
  by_id int not null references people,
  at timestamptz not null default now(),
  undone_at timestamptz,
  undo jsonb                          -- emptied when the time is over
);
create unique index joins_gone on joins (gone_id) where undone_at is null;
create index on joins (kept_id);
-- Pairs that admin has looked at and that are two horses.
create table not_same (
  low_id int not null references horses on delete cascade,
  high_id int not null references horses on delete cascade,
  primary key (low_id, high_id),
  check (low_id < high_id)
);
alter table joins enable row level security;
alter table not_same enable row level security;
