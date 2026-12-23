# Fairs and shows

Task: #26

## Rules

- Admin adds a fair at `/fairs`: name, city, state, first and last day, and details if there are any. Admin can correct or remove it. The same name can be there once for each year.
- Everybody sees the calendar: what is coming first, then what is over. It is linked in the footer and in Settings.
- An owner who adds a show record chooses the fair from the list. "Another show" opens the fields for the name, city and year as before. A fair can be chosen from its first day on.
- Admin checks each result as before. The page of the fair lists the verified ones by class, the best first.
- A record typed by hand before the fair was in the calendar is linked when it has the same name and year.
- When a fair is corrected, its records follow. When it is removed, the records stay with the horses.

## Database

`035_fairs.sql` adds the table `fairs` and the column `shows.fair_id`. Existing records stay as they are.
