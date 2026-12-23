-- Fairs and shows that admin writes down. A show record that was chosen from here keeps its own words, so it stays when the fair is removed.
create table fairs (
  id serial primary key,
  name text not null,
  place text not null,
  state text not null default '',
  from_day date not null,
  to_day date not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  check (from_day <= to_day)
);
create index on fairs (from_day);
alter table fairs enable row level security;
alter table shows add column fair_id int references fairs on delete set null;
create index on shows (fair_id) where fair_id is not null;
