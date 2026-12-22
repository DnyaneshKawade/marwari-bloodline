-- One photo of each horse is its cover. Until now the newest one was shown first, so that one becomes the cover.
alter table files add column cover boolean not null default false, add constraint cover_is_photo check (not cover or kind = 'photo');
update files set cover = true where id in (select distinct on (horse_id) id from files where kind = 'photo' order by horse_id, created_at desc);
create unique index files_one_cover on files (horse_id) where cover;
create or replace view horse_now with (security_invoker = true) as
select h.*, p.name as owner_name, p.farm as owner_farm, p.place as owner_place, (p.phone is not null) as owner_member,
  case when p.status = 'active' then p.contact end as owner_contact, f.id as photo,
  s.name as sire_name, sg.status as sire_status, d.name as dam_name, dg.status as dam_status
from horses h
left join people p on p.id = h.owner_id
left join lateral (select id from files where horse_id = h.id and kind = 'photo' order by cover desc, created_at desc limit 1) f on true
left join parentage sg on sg.foal_id = h.id and sg.role = 'sire'
left join horses s on s.id = sg.parent_id
left join parentage dg on dg.foal_id = h.id and dg.role = 'dam'
left join horses d on d.id = dg.parent_id;
