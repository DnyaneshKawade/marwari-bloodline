-- Notifications on the phone, sent by the site itself. No outside account is needed: the key pair is made on first use.
alter table people add column notify_approvals boolean not null default true, add column notify_foals boolean not null default true;

-- One row for a browser that said yes. It belongs to a login, so logging out, a new password or a block ends it too.
create table push_devices (
  endpoint text primary key,
  session_hash text not null unique references sessions on delete cascade,
  person_id int not null references people on delete cascade,
  p256dh text not null,
  auth text not null,
  language text not null default 'en',
  created_at timestamptz not null default now()
);
create index on push_devices (person_id);

-- What each member was already told, so that nobody hears the same thing again and again.
create table push_told (
  person_id int not null references people on delete cascade,
  matter text not null,
  times int not null default 1,
  told_on date not null,
  primary key (person_id, matter)
);

-- One row: the key pair that proves to the phone makers who is sending, and the day of the last daily run.
create table push_key (
  one boolean primary key default true check (one),
  public_key text not null,
  private_key text not null,
  ran_on date
);
alter table push_devices enable row level security;
alter table push_told enable row level security;
alter table push_key enable row level security;
