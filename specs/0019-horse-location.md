# Location of a horse

Task: #92

## Rules

- Edit has an optional location for the horse: state, district, taluka and address. It is for a horse that is not at its owner's place, or whose owner has not joined.
- Empty means that the horse is at its owner's place, which owners change under Settings.
- The profile shows it under Details. The search filter and the assistant use the horse's own location first, then the owner's.
- After a sale the horse is at the new owner's place, so its own location is cleared.

## Database

`016_horse_place.sql` adds five columns to `horses`, empty for every horse that is there, and makes the view `horse_now` again.
