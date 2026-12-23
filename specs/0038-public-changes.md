# Public history of changes

Task: #33

## Problem

Trust needs to show who changed a bloodline, and when.

## Rules

- The Details tab of a horse lists changes of its parents, owner and marks, its name and its birth date, the newest first. Five show at once, the older ones on a press.
- Each line says what changed, on which day (Indian time), and who did it: the farm or member with a link, or "Admin". The name of a blocked member is left out.
- Nothing else of the log is public: no reports, claims that were refused, notes, prices, photos, or names of buyers. No phone numbers and no files.

## How

The log already holds every change and cannot be edited. `domain/history.ts` names the lines that are public, one by one, and rewrites them. A line that is not named stays with admin, so a new kind of entry is never public by accident. `test/history.test.ts` checks both sides.

## Database

No change.
