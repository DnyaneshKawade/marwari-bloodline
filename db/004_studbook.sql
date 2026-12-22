-- Villages and towns of India. Filled by scripts/migrate.mjs from places.tsv.gz.
create table places (
  id int primary key,
  name text not null,
  name_key text not null,
  district text not null,
  state text not null,
  pin text not null,
  lat real not null,
  lng real not null,
  size int not null                  -- bigger places come first in suggestions
);
create index places_name on places (name_key text_pattern_ops);
create index places_pin on places (pin text_pattern_ops);
alter table places enable row level security;

-- Kilometres in a straight line between two points.
create function km(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8 language sql immutable parallel safe as $$
  select 12742 * asin(least(1, sqrt(sin(radians(lat2 - lat1) / 2) ^ 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lng2 - lng1) / 2) ^ 2)))
$$;

-- contact is the number a member chose to show. The login number in phone is never public.
alter table people add column contact text, add column place_id int references places;
create index people_place on people (place_id) where place_id is not null;

alter table horses add column at_stud boolean not null default false,
  add column stud_fee int check (stud_fee > 0),   -- rupees; null = ask the owner
  add column stud_note text not null default '',
  add constraint only_males_at_stud check (not at_stud or sex = 'male');
create index horses_at_stud on horses (born desc nulls last, id desc) where at_stud and hold is null;

-- A file is either in data or, when stored is true, in the object store under its id.
alter table files alter column data drop not null, add column stored boolean not null default false,
  add constraint file_somewhere check (stored or data is not null);

create table reports (
  id serial primary key,
  horse_id int not null references horses on delete cascade,
  person_id int not null references people,
  reason text not null,
  note text not null default '',
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index one_open_report on reports (horse_id, person_id) where open;
alter table reports enable row level security;

drop view horse_now;
create view horse_now with (security_invoker = true) as
select h.*, p.name as owner_name, p.farm as owner_farm, p.place as owner_place, (p.phone is not null) as owner_member,
  case when p.status = 'active' then p.contact end as owner_contact, p.place_id as owner_place_id, f.id as photo,
  s.name as sire_name, sg.status as sire_status, d.name as dam_name, dg.status as dam_status
from horses h
left join people p on p.id = h.owner_id
left join lateral (select id from files where horse_id = h.id and kind = 'photo' order by created_at desc limit 1) f on true
left join parentage sg on sg.foal_id = h.id and sg.role = 'sire'
left join horses s on s.id = sg.parent_id
left join parentage dg on dg.foal_id = h.id and dg.role = 'dam'
left join horses d on d.id = dg.parent_id;
