# Notifications on the phone

Tasks: #22 and #77.

## Rules

- A member turns them on in Settings, on each phone. The browser is asked only after a press.
- Two kinds, each with its own switch: approvals and transfers, and foals that are expected.
- An open question is announced when it comes, and once more after 7 days if it is still open. Several open questions make one notification.
- The owner of a mare in foal hears 30 days and 7 days before the expected day. Once a horse is late, nothing is sent about it.
- Once a day, between 8:30 and 9:30, one message about the farms they follow and one about new followers, only when there is something. One switch in Settings turns both off (`0076`).
- Admin also hears about new members, held entries, claims, show records, DNA reports and reports, in English.
- The text is in the language chosen on that phone. It names horses, never a phone number.
- A phone belongs to one login. Logging out, a new password, a block or an expired login ends it. A phone that the push service no longer knows is forgotten.
- On an iPhone the site must first be added to the home screen, and Settings says so.

## How it works

- Web Push, straight from our server to the push service of the browser's maker. No account, no cost. The messages are encrypted with the keys of the phone.
- The site makes its own key pair on first use and keeps it in the database, so nobody has to set anything up.
- `run()` in `server/form.ts` calls `tellWaiting()` after every save, once the answer has gone out. It looks for open questions that were not told yet. A new kind of question is one more line in that query and one in `ASKS`.
- What was told is written down in the same statement that finds it, so two runs at once cannot send it twice.
- Vercel calls `/api/daily` once a day between 8:30 and 9:30 in India. The free plan allows one run a day. The address is open, because a second call on the same day does nothing.
- The address of a phone comes from the browser, so only the push services of Google, Mozilla, Apple and Microsoft are accepted.

## Database

`020_notifications.sql` adds two switches to `people` and the tables `push_devices`, `push_told` and `push_key`.
