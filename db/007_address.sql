-- Where a member is: state, district and taluka from data/areas.json, and an address in their own words.
-- lat and lng are those of the main town of the taluka. The list of villages (places, place_id) is no longer used;
-- it stays until the version that read it is gone.
alter table people add column address text not null default '', add column state text not null default '', add column district text not null default '',
  add column taluka text not null default '', add column lat real, add column lng real;
update people p set state = l.state, district = l.district, lat = l.lat, lng = l.lng from places l where l.id = p.place_id;
create index people_area on people (state, district) where state <> '';
