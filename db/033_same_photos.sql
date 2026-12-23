-- A tiny grey copy of each photo, 32 x 32 dots, to find the same picture on two horses. "compared" says that it was held against all others.
alter table files add column print bytea, add column compared boolean not null default false;
create index files_to_compare on files (created_at) where kind = 'photo' and not compared;
create table same_photos (
  a uuid not null references files on delete cascade,
  b uuid not null references files on delete cascade,
  fine boolean not null default false, -- admin looked at it and it may stay
  found_at timestamptz not null default now(),
  primary key (a, b)
);
create index on same_photos (b);
alter table same_photos enable row level security;
