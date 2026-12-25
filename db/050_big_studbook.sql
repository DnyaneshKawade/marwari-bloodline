-- Discover reads a fresh part of the studbook every day from this order, not every horse.
create index horses_spread on horses (md5(id::text)) where hold is null;
-- Who opened a horse, without reading what everyone opened.
create index opened_horse on opened (what, day) where kind = 'horse' and tapped;
