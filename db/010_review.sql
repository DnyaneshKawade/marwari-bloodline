-- Indian names are spelled by ear: Veer or Vir, Toofan or Tufan, Shekhar or Sekhar. Both spellings get the same key.
create function sound_key(name text) returns text language sql immutable strict parallel safe as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    replace(replace(replace(replace(replace(regexp_replace(lower(name), '[[:space:][:punct:]]', '', 'g'),
      'ph', 'f'), 'w', 'v'), 'z', 'j'), 'x', 'ks'), 'q', 'k'),
    'ck|c(?!h)', 'k', 'g'), 'ee|ii|ea|ie|y', 'i', 'g'), 'oo|uu|ou', 'u', 'g'), '(?<=[bcdgjkpst])h|h$', '', 'g'), '(.)\1+', '\1', 'g')
$$;
alter table horses add column sound text generated always as (sound_key(name)) stored;
create index horses_sound on horses using gin (sound gin_trgm_ops);
create index horses_sound_same on horses (sound);

-- What admin still has to look at is a handful of rows among all horses.
create index horses_held on horses (id) where hold is not null;
create index horses_dna_sent on horses (id) where dna = 'sent';
