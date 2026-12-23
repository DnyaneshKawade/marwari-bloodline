-- The day a horse was sold, which decides who confirms the foals of earlier coverings.
alter table transfers add column sold_on date not null default current_date;

-- A horse sold to a person who has not joined yet. The horse is already in the buyer's name (to_id, a person
-- without a phone). When a member with this phone is approved, the horse waits for them. The phone is never public.
create table sales (
  horse_id int primary key references horses on delete cascade,
  by_id int not null references people,
  to_id int not null references people,
  phone text,
  created_at timestamptz not null default now()
);
create index on sales (phone);
alter table sales enable row level security;
