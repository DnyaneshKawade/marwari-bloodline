-- The bell on the home page: when the member last looked, and which open matters without a time of their own they have seen by then.
alter table people add notes_seen_at timestamptz not null default now(), add notes_known text[] not null default '{}';
-- One message a day about followed farms and new followers.
alter table people add notify_news boolean not null default true;
create index on follows (farm_id, at desc);
create index parentage_decided on parentage (decided_at) where status = 'verified';
-- Farms are now told who follows them. Those who followed before this were not told so, and stay unnamed.
alter table follows add named boolean not null default false;
alter table follows alter named set default true;
