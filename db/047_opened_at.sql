-- When a horse was opened, so that a member finds the last ones again on the home page. The rows still go after eight days.
alter table opened add column at timestamptz not null default now();
