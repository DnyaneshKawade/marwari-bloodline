-- When a member last came to the home page and when the visit before that was, so that news since then stands higher.
alter table people add column visit_at timestamptz, add column visit_before timestamptz;
