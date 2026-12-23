-- One row: when the backup job last finished. The job writes it, and the admin page shows it.
create table backup_done (one boolean primary key default true check (one), at timestamptz not null);
alter table backup_done enable row level security;
