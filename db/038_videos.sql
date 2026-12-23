-- Links to public videos on Instagram, YouTube and Facebook, for a horse or for a farm. Only the address is kept, never the video.
create table videos (
  id int generated always as identity primary key,
  horse_id int references horses on delete cascade,
  person_id int references people on delete cascade,
  url text not null check (length(url) <= 300),
  added_by int not null references people,
  added_at timestamptz not null default now(),
  check ((horse_id is null) <> (person_id is null)),
  unique (horse_id, url),
  unique (person_id, url)
);
alter table videos enable row level security;
