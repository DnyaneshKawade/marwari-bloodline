-- A third kind: the address that only a program opens.
alter table opened drop constraint opened_kind_check;
alter table opened add constraint opened_kind_check check (kind in ('horse', 'list', 'trap'));
