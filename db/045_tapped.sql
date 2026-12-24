-- Until today a finger that only touched a card while scrolling was noted as a horse opened (#163).
-- Those notes stay for the limits, but the number an owner reads leaves them out. After eight days none is left and the column can go.
alter table opened add column tapped boolean not null default false;
alter table opened alter column tapped set default true;
