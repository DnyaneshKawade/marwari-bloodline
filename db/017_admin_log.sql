-- The history is also the log of what admins did. Nothing may change or remove an entry.
alter table history add column about_id int references people;
create index on history (person_id, id desc);
create function keep_history() returns trigger language plpgsql as $$ begin raise exception 'The history cannot be changed.'; end $$;
create trigger history_is_kept before update or delete or truncate on history for each statement execute function keep_history();

-- Admin looking at the site as a member, to help them. It belongs to one login of the admin and ends by itself.
create table support_views (
  id serial primary key,
  session_hash text not null,
  admin_id int not null references people,
  member_id int not null references people,
  reason text not null,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null default now() + interval '15 minutes',
  ended_at timestamptz
);
create unique index support_views_open on support_views (session_hash) where ended_at is null;
create index on support_views (member_id, id desc);
alter table support_views enable row level security;
