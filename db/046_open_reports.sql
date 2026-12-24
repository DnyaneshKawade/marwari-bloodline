-- Whether everyone may open a DNA report (#174). Reports that exist were attached as private and stay so until their owner opens them.
alter table files add column open boolean not null default false;
