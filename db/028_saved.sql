-- Horses that a member saved, and the private lists they put them in.
create table saved_horses (
  person_id int not null references people on delete cascade,
  horse_id int not null references horses on delete cascade,
  at timestamptz not null default now(),
  primary key (person_id, horse_id)
);
create index on saved_horses (horse_id);
create table lists (
  id int generated always as identity primary key,
  person_id int not null references people on delete cascade,
  name text not null check (length(name) between 1 and 40),
  unique (person_id, name),
  unique (id, person_id)
);
-- A horse in a list is always saved too, and a list holds horses of its own member only.
create table list_horses (
  list_id int not null,
  person_id int not null,
  horse_id int not null,
  primary key (list_id, horse_id),
  foreign key (list_id, person_id) references lists (id, person_id) on delete cascade,
  foreign key (person_id, horse_id) references saved_horses on delete cascade
);
create index on list_horses (person_id, horse_id);
alter table saved_horses enable row level security;
alter table lists enable row level security;
alter table list_horses enable row level security;
