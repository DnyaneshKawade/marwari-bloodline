-- The breeder of a horse: a member, or a person known only by name (like an owner who has not joined).
-- Empty means not known.
alter table horses add column breeder_id integer references people(id);
