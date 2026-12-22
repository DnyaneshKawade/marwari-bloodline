-- Each village or town with its taluka (tehsil). Filled by scripts/migrate.mjs, which also brings older rows up to date.
alter table places add column taluka text not null default '';
create index places_area on places (state, district, taluka);

-- What a stud farm tells about itself. map_url is a Google Maps link the member chose to share; the site never works one out.
alter table people add column about text not null default '', add column founded int check (founded between 1500 and 2200), add column map_url text not null default '';

-- A file belongs to a horse, or to a member: the photo of the farm.
alter table files alter column horse_id drop not null, add column person_id int references people on delete cascade,
  drop constraint files_kind_check, add constraint files_kind_check check (kind in ('photo','dna','farm')),
  add constraint file_belongs check ((kind = 'farm') = (person_id is not null) and (kind = 'farm') = (horse_id is null));
create unique index one_farm_photo on files (person_id) where person_id is not null;
