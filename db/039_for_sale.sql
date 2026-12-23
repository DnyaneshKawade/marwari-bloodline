-- A horse can be marked for sale, with a price or without. The site takes no part in the sale.
alter table horses add column for_sale boolean not null default false,
  add column sale_price int check (sale_price > 0), -- rupees; null = ask the owner
  add column sale_note text not null default '',
  add constraint late_not_for_sale check (not (late and for_sale));
create index horses_for_sale on horses (born desc nulls last, id desc) where for_sale and hold is null;
-- The view names every column of the table as it was, so it is made again.
drop view horse_now;
create view horse_now with (security_invoker = true) as
select h.*, p.name as owner_name, p.farm as owner_farm, p.place as owner_place, (p.phone is not null) as owner_member,
  case when p.status = 'active' then p.contact end as owner_contact, f.id as photo,
  s.name as sire_name, s.late as sire_late, sg.status as sire_status, d.name as dam_name, d.late as dam_late, dg.status as dam_status
from horses h
left join people p on p.id = h.owner_id
left join lateral (select id from files where horse_id = h.id and kind = 'photo' order by cover desc, created_at desc limit 1) f on true
left join parentage sg on sg.foal_id = h.id and sg.role = 'sire'
left join horses s on s.id = sg.parent_id
left join parentage dg on dg.foal_id = h.id and dg.role = 'dam'
left join horses d on d.id = dg.parent_id;
