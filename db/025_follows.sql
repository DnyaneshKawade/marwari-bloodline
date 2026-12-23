-- Members can follow stud farms and owners. The page of a farm shows how many do.
create table follows (
  follower_id int not null references people on delete cascade,
  farm_id int not null references people on delete cascade,
  at timestamptz not null default now(),
  primary key (follower_id, farm_id),
  check (follower_id <> farm_id)
);
create index on follows (farm_id);
alter table follows enable row level security;
