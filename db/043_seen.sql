-- The last day a member opened the site, so that admin sees how many come back. The login alone does not say it, because it lasts 90 days.
alter table people add column seen_on date;
update people set seen_on = (last_login at time zone 'Asia/Kolkata')::date where last_login is not null;
