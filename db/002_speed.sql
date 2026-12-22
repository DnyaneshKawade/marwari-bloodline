create extension if not exists pg_trgm;

-- The current owner is kept on the horse, so lists need no look-up through the ownership history.
alter table horses add column owner_id int references people;
update horses h set owner_id = (select person_id from ownerships where horse_id = h.id order by seq desc limit 1);
create function set_owner() returns trigger language plpgsql as $$
begin
  update horses set owner_id = (select person_id from ownerships where horse_id = coalesce(new.horse_id, old.horse_id) order by seq desc limit 1)
  where id = coalesce(new.horse_id, old.horse_id);
  return null;
end $$;
create trigger ownership_changed after insert or update or delete on ownerships for each row execute function set_owner();

-- A small copy of each photo for lists.
alter table files add column thumb bytea, add column width int, add column height int;

create index horses_newest on horses (born desc nulls last, id desc) where hold is null;
create index horses_owner on horses (owner_id);
create index horses_name on horses using gin (name_key gin_trgm_ops);
create index people_name on people using gin (name gin_trgm_ops);
create index people_farm on people using gin (farm gin_trgm_ops);
create index pregnancies_stallion on pregnancies (stallion_id);
create index transfers_to on transfers (to_id);

drop view horse_now;
create view horse_now as
select h.*, p.name as owner_name, p.farm as owner_farm, p.place as owner_place, (p.phone is not null) as owner_member, f.id as photo,
  s.name as sire_name, sg.status as sire_status, d.name as dam_name, dg.status as dam_status
from horses h
left join people p on p.id = h.owner_id
left join lateral (select id from files where horse_id = h.id and kind = 'photo' order by created_at desc limit 1) f on true
left join parentage sg on sg.foal_id = h.id and sg.role = 'sire'
left join horses s on s.id = sg.parent_id
left join parentage dg on dg.foal_id = h.id and dg.role = 'dam'
left join horses d on d.id = dg.parent_id;
