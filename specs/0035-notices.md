# Notices to members

Task: #89

## Problem

Admin cannot tell members about a change on the site or a fair.

## Rules

- Only admin writes a notice, at `/notices`: up to 200 letters, a first and a last day (both included, Indian time), for everybody or for the members of one state.
- English and Hindi are required, the other languages are optional. Without them, Marathi, Punjabi and Gujarati readers get the Hindi, and the others the English.
- It stands below the header of every page, two at most at a time, the newest first. Visitors see the ones for everybody.
- Whoever closes a notice does not see it again. Members: on any phone, kept in the database. Visitors: in this browser, kept in a cookie.
- Admin sees how many members closed it, and can remove it. A notice is not edited: remove it and write a new one. Writing and removing are in the log.

## How

`domain/notices.ts` holds the rules, `server/queries/notices.ts` asks for the notices of this reader on each page, `components/Notices.tsx` shows them.

## Database

`027_notices.sql` adds `notices` and `closed_notices`. No existing data changes.
