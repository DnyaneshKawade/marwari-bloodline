-- Short updates that an owner writes about a horse, with one photo at most. The photo is one of the photos of the horse and counts towards their limit.
create table posts (
  id int generated always as identity primary key,
  horse_id int not null references horses on delete cascade,
  person_id int not null references people,
  text text not null check (length(text) between 1 and 300),
  file_id uuid references files on delete set null,
  created_at timestamptz not null default now()
);
create index on posts (horse_id, created_at desc);
create index on posts (file_id);
alter table posts enable row level security;
