-- Admin called or visited this stud farm, and on which day. Only admin can set it.
alter table people add column farm_check text check (farm_check in ('call', 'visit')), add column farm_checked_on date, add constraint farm_check_has_day check ((farm_check is null) = (farm_checked_on is null));
