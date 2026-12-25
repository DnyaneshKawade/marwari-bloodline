-- Parts of the site that admin can turn on and off. Each part has its row from its own migration.
create table features (name text primary key, is_on boolean not null);
insert into features (name, is_on) values ('levels', true);
alter table features enable row level security;
