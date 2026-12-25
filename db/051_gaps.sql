-- An ancestor that is known although the horse between is not. "Kaluaa is the sire of the sire of Pathedi, whose own sire nobody knows."
-- The one between is no horse of the register, so it never comes up in a search, a count or a list.
create table gaps (
  foal_id int not null references horses on delete cascade,
  path text not null check (path ~ '^[sd]{2,4}$'), -- 'ss' is the sire's sire, 'sd' the sire's dam
  ancestor_id int not null references horses on delete cascade,
  added_by int references people on delete set null,
  at timestamptz not null default now(),
  primary key (foal_id, path),
  check (foal_id <> ancestor_id)
);
create index on gaps (ancestor_id);
alter table gaps enable row level security;
-- Every way up from a horse. A parent that is named goes before a gap in the same place.
create view ways with (security_invoker = true) as
  select foal_id, parent_id, status, left(role, 1) as way from parentage
  union all select g.foal_id, g.ancestor_id, 'pending', g.path from gaps g
    where not exists (select 1 from parentage p where p.foal_id = g.foal_id and p.role = case left(g.path, 1) when 's' then 'sire' else 'dam' end);
