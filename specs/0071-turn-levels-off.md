# Admin turns levels and badges on and off

Task: #189, on top of `0070`.

- The admin page has "Feature toggles" near the top, and Settings leads admin to it. It has one row for each part of the site that can be switched. The first is "Levels and badges". It works at once, for everybody, without a deploy, and is noted in the activity log.
- While off: no level or badge on any page, no news of a level on the home, no row in Settings, and `/level` leads to Settings.
- Points are counted from the records, so nothing is lost while off.
- It starts turned on, because levels were already live.
- A new part that can be switched needs a row in `domain/features.ts` and one in a migration.

## Database

`049_features.sql`: table `features` with a name and whether it is on.
