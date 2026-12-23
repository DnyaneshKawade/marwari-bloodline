-- Horses with a verified dam and no breeder: the breeder is the owner of the dam on the day of birth.
-- Only where that owner is certain: an exact day of birth, or a dam that never changed hands.
update horses h set breeder_id = w.person_id
from (
  select g.foal_id, o.person_id
  from parentage g join horses f on f.id = g.foal_id
  cross join lateral (
    select person_id from ownerships where horse_id = g.parent_id
      and ((not f.born_year_only and f.born is not null and (from_date is null or from_date <= f.born))
        or (select count(*) from ownerships x where x.horse_id = g.parent_id) = 1)
    order by seq desc limit 1
  ) o
  where g.role = 'dam' and g.status = 'verified' and f.breeder_id is null and o.person_id is not null
) w where h.id = w.foal_id and h.breeder_id is null;
