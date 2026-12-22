-- The colour as typed, when it is not in the list.
alter table horses add column colour_name text not null default '';

create table shows (
  id serial primary key,
  horse_id int not null references horses on delete cascade,
  show text not null,
  place text not null default '',
  year int not null,
  class text not null,
  result text not null,
  status text not null default 'pending' check (status in ('pending','verified')),
  added_by int not null references people,
  created_at timestamptz not null default now(),
  unique (horse_id, show, year, class)
);
create index on shows (status) where status = 'pending';

-- Supabase offers every public table through its own web API. The site connects as the owner of
-- the tables, so row level security without any policy closes that API and changes nothing here.
-- Every new table needs the same line, and every new view needs security_invoker.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and tableowner = current_user loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

drop view horse_now;
create view horse_now with (security_invoker = true) as
select h.*, p.name as owner_name, p.farm as owner_farm, p.place as owner_place, (p.phone is not null) as owner_member, f.id as photo,
  s.name as sire_name, sg.status as sire_status, d.name as dam_name, dg.status as dam_status
from horses h
left join people p on p.id = h.owner_id
left join lateral (select id from files where horse_id = h.id and kind = 'photo' order by created_at desc limit 1) f on true
left join parentage sg on sg.foal_id = h.id and sg.role = 'sire'
left join horses s on s.id = sg.parent_id
left join parentage dg on dg.foal_id = h.id and dg.role = 'dam'
left join horses d on d.id = dg.parent_id;
