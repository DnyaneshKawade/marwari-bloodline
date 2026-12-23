-- Which side of the horse a photo shows. Empty for all other photos. A horse has one photo of each side.
alter table files add column side text, add constraint side_of_photo check (side is null or (kind = 'photo' and side in ('left', 'right', 'front', 'back')));
create unique index files_one_side on files (horse_id, side) where side is not null;
