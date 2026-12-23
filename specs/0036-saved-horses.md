# Save horses to a list

Task: #75

## Problem

A mare owner compares several stallions over weeks and has to search for each one again.

## Rules

- A bookmark stands on every horse: over the photo on cards and grids, and beside the name on the profile. One press saves, another takes it away. A visitor is sent to log in.
- A saved horse can be put in private lists such as "Stallions for Rani", from its profile. A horse can be in several lists. Taking the bookmark away takes it out of all lists.
- Everything is under Settings, Saved horses. Only the member sees it: not other members, and not admin while looking as a member.
- A horse that is not public any more leaves the lists and the numbers quietly, and comes back if it becomes public again. A deleted horse is gone.
- When two entries are joined, whoever saved the one that goes has the other. Taking the join back leaves it that way.
- 500 saved horses and 30 lists for each member at most.

## How

`components/Save.tsx` keeps the saved ids for the whole site, so the mark changes at once everywhere, and goes back if saving fails. `server/actions/saved.ts` writes, `server/queries/saved.ts` reads.

## Database

`028_saved.sql` adds `saved_horses`, `lists` and `list_horses`. The keys make sure that a list holds only horses that its own member saved. No existing data changes.
