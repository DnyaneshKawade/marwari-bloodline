# Joining two entries of one horse

Task: #87

## Rules

- Only admin joins. `/duplicates` lists likely pairs: the same or a similar sound of the name, the same type and birth year, and no two microchips. Same parents and same owner come first. A pair that is two horses can be dismissed.
- Any two horses can be compared from "Join a duplicate" on a horse, or from a held entry under Approvals.
- Admin sees both side by side. What only one entry knows is taken. Where both differ admin chooses, and a full birth date, a verified parent and an owner who is a member are offered first.
- Different microchips, birth years or parents and two verified DNA reports are pointed out. A male and a female, or a horse and its ancestor, cannot be joined.
- Foals, photos, DNA reports, show records, coverings and reports of both stay. Of two equal show records or coverings the confirmed one stays.
- The owners of one entry are taken as a whole, with their open transfer, sale or claim. Open questions go to whoever owned the horse on that day.
- The public ID that goes keeps leading to the horse, in the address and in the search.
- A join can be undone for 30 days. What was added since then stays with the horse that kept its ID. It cannot be undone after the owner changed or the horse was joined again, until that is undone first.

## How it works

- `server/joins.ts` moves everything in one transaction and removes the second entry. The other parts of the site therefore need no rule about joined horses.
- The row in `joins` holds the rows as they were. The daily run empties it after 30 days.

## Not in this task

Taking back a single edit of a horse from its history.

## Database

`021_joins.sql` adds the tables `joins` and `not_same`.
