-- The covering register. pregnancies says which mare is in foal now, one per mare; this keeps every covering for good.
create table coverings (
  id serial primary key,
  mare_id int not null references horses on delete cascade,
  stallion_id int not null references horses on delete cascade,
  covered_on date not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  approver_id int references people, -- the owner of the mare on that day
  recorded_by int references people,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (mare_id, stallion_id, covered_on)
);
create index on coverings (stallion_id, covered_on desc);
create index on coverings (approver_id) where status = 'pending';
alter table coverings enable row level security;
insert into coverings (mare_id, stallion_id, covered_on, status, decided_at) select mare_id, stallion_id, covered_on, 'verified', now() from pregnancies p join horse_now h on h.id = p.mare_id where p.status = 'verified' and h.owner_member;
