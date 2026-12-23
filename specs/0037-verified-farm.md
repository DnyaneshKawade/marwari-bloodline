# Verified stud farm mark

Task: #78

## Problem

Verified parents mean little if nobody has checked that the farm itself is real.

## Rules

- Admin gives the mark on the page of a member, after a call or a visit, with the day of it. It needs an approved member with a farm name.
- Admin can take it away at any time. Both are in the log.
- A new farm name, state, district or taluka takes the mark away, because something else was checked. The member is told this on the form before saving. Blocking a member takes it away too.
- It shows on the farm page, in the list of farms, in the search suggestions, and beside the owner on each of its horses.
- The farm page says what was checked, how and when, that it says nothing about the horses, and that the mark is never sold.
- Helpers cannot give it.

## Database

`029_farm_mark.sql` adds `people.farm_check` and `people.farm_checked_on`. No existing data changes, so no farm has the mark at first.
