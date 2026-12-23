# Limits against bulk copying

Task: #142, second part.

## Rules

- For each reader and day it is noted which horses and which pages of lists were opened. The same one counts once. A list is a page of `/horses` or a farm.
- A member can open 300 horses and 200 lists a day, a visitor 60 and 60. The numbers are in `domain/limits.ts`. They are a first guess, to be set from real use.
- Over the limit a member reads that it is enough for today, a visitor is asked to log in. Nobody is blocked by the site itself. What was opened earlier that day stays open. A member's own horses and farm are never closed.
- Admin has no limit, also not while looking as a member.
- Making a share picture counts as opening the horse.
- Searches while typing: 90 a minute for each reader, counted in the memory of the server.
- `/admin` names every member who opened 120 horses or 100 lists in one day, for eight days, with a link to the member's page, where the account can be blocked.
- A visitor is noted by a code made from the internet address and the day. It is deleted the next day, the notes on members after eight days. The Privacy page says so.

## Trap

- Every page holds a link to `/horses/export` that no person sees, and `robots.txt` forbids it. A visitor who opens it has to log in for the rest of the day. A member is not stopped, only named on `/admin`, because a helper in the browser may have opened it.
- No invented horses.

## Mark on photos

- The large photo of a horse carries "Marwari Studbook" and the MBR number in a corner. It is drawn when the photo is sent. The kept photo does not change.
- Small photos, photos of farms and DNA reports have no mark.

## Not part of this

Addresses that cannot be guessed and the Terms (#142, next parts).

## Database

`036_opened.sql`: a new table. `037_trap.sql`: one more kind in it. Nothing existing changes.
