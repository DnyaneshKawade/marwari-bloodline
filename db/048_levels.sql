-- The highest level of which the member has been told. Points themselves are never kept, they are counted from the records.
alter table people add column level_seen smallint not null default 0;
