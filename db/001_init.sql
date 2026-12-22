-- A person without a phone number is an owner that a member named, not a member.
create table people (
  id serial primary key,
  name text not null,
  farm text not null default '',
  place text not null default '',
  phone text unique,
  password text,
  role text not null default 'member' check (role in ('member','admin')),
  status text not null default 'new' check (status in ('new','active','blocked')),
  created_at timestamptz not null default now(),
  check ((phone is null) = (password is null))
);

create table sessions (
  token_hash text primary key,
  person_id int not null references people on delete cascade,
  expires_at timestamptz not null
);

create table login_attempts (key text not null, at timestamptz not null default now());
create index on login_attempts (key, at);

create table horses (
  id serial primary key,
  name text not null,
  name_key text not null,
  sex text not null check (sex in ('male','female')),
  born date,
  born_year_only boolean not null default false,
  colour text not null,
  markings text not null default '',
  microchip text unique,
  dna text not null default 'none' check (dna in ('none','sent','verified','mismatch')),
  listed_by int not null references people,
  hold text,                         -- why admin must check before it is public
  created_at timestamptz not null default now()
);
create index on horses (name_key);

-- Newest seq is the current owner. person_id null = owner not known.
create table ownerships (
  seq serial primary key,
  horse_id int not null references horses on delete cascade,
  person_id int references people,
  from_date date
);
create index on ownerships (horse_id, seq);
create index on ownerships (person_id);

-- approver_id null = admin decides.
create table parentage (
  foal_id int not null references horses on delete cascade,
  role text not null check (role in ('sire','dam')),
  parent_id int not null references horses on delete cascade,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  approver_id int references people,
  covered_on date,
  decided_at timestamptz,
  primary key (foal_id, role),
  check (foal_id <> parent_id)
);
create index on parentage (parent_id);
create index on parentage (approver_id) where status = 'pending';

create table pregnancies (
  mare_id int primary key references horses on delete cascade,
  stallion_id int not null references horses on delete cascade,
  covered_on date not null,
  status text not null default 'pending' check (status in ('pending','verified')),
  approver_id int references people
);

create table transfers (
  horse_id int primary key references horses on delete cascade,
  from_id int not null references people,
  to_id int not null references people,
  created_at timestamptz not null default now()
);

create table claims (
  horse_id int primary key references horses on delete cascade,
  person_id int not null references people
);

create table files (
  id uuid primary key default gen_random_uuid(),
  horse_id int not null references horses on delete cascade,
  kind text not null check (kind in ('photo','dna')),
  mime text not null,
  data bytea not null,
  added_by int not null references people,
  created_at timestamptz not null default now()
);
create index on files (horse_id, kind, created_at);

-- Who changed what. Never edited or deleted by the app.
create table history (
  id bigserial primary key,
  at timestamptz not null default now(),
  person_id int references people,
  horse_id int,
  what text not null
);
create index on history (horse_id);

create view horse_now as
select h.*, o.person_id as owner_id, p.name as owner_name, p.farm as owner_farm, p.place as owner_place,
  (p.phone is not null) as owner_member, f.id as photo
from horses h
left join lateral (select person_id from ownerships where horse_id = h.id order by seq desc limit 1) o on true
left join people p on p.id = o.person_id
left join lateral (select id from files where horse_id = h.id and kind = 'photo' order by created_at desc limit 1) f on true;
