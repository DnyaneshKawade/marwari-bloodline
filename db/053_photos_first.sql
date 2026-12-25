-- Lists show horses with a photo first. Each horse remembers whether it has one, so that a large list need not look into the files.
alter table horses add has_photo boolean not null default false;
update horses set has_photo = true where id in (select horse_id from files where kind = 'photo');
create function note_photo() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and old.kind = 'photo' then
    update horses set has_photo = false where id = old.horse_id and has_photo and not exists (select 1 from files where horse_id = old.horse_id and kind = 'photo');
  end if;
  if tg_op <> 'DELETE' and new.kind = 'photo' then
    update horses set has_photo = true where id = new.horse_id and not has_photo;
  end if;
  return null;
end $$;
create trigger photo_changed after insert or delete or update of horse_id, kind on files for each row execute function note_photo();
create index horses_photo_first on horses (has_photo desc, born desc nulls last, id desc) where hold is null;
