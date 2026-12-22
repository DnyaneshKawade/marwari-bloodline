-- The list of 165,000 villages is no longer used. Members keep their address, state, district, taluka and position,
-- which 007_address.sql copied to people.
alter table people drop column place_id;
drop table places;
drop table if exists places_next;
