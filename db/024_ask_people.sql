-- The assistant finds farms and people by ear, as it finds horses. Words that every farm has in its name do not count.
-- PostgreSQL 17 builds an index without looking into "public", so the inner function is named in full.
create function farm_key(farm text) returns text language sql immutable strict parallel safe as $$
  select public.sound_key(regexp_replace(lower(farm), '\m(stud|farm|farms|studfarm|stable|stables|horse|horses|marwari)\M', '', 'g'))
$$;
create index people_name_sound on people (sound_key(name));
create index people_first_sound on people (sound_key(split_part(name, ' ', 1)));
create index people_farm_sound on people (farm_key(farm)) where farm <> '';
create index horses_listed_by on horses (listed_by);
create index horses_breeder on horses (breeder_id) where breeder_id is not null;
