-- One row: who answers complaints, shown on the Terms page. Admin changes it on the admin page.
-- It begins with a dummy, which the site recognises by its example.com address.
create table complaints_contact (one boolean primary key default true check (one), name text not null check (name <> ''), email text not null check (email like '%@%'));
insert into complaints_contact (name, email) values ('Complaints contact', 'complaints@example.com');
alter table complaints_contact enable row level security;
