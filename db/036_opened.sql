-- Who opened which horse or list on which day, to notice and stop bulk copying. Kept for eight days.
-- who: 'm' and the id of a member, or 'v' and a one-way code of the address and the day of a visitor.
create table opened (
  who text not null,
  day date not null,
  kind text not null check (kind in ('horse', 'list')),
  what text not null,
  primary key (who, day, kind, what)
);
create index on opened (day);
alter table opened enable row level security;
