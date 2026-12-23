# Activity log, and looking as a member

Tasks: #83, #82

## Activity log

- `/log`, for admin only: what admins did, or everyone, newest first. Filters: person, words, first and last day (Indian time).
- It is the same history that horses already have. An entry is written in the same transaction as the action. The database refuses to change or remove entries, whoever asks.
- Passwords and DNA files are never in it.

## Looking as a member

- Members, Manage: admin writes what they want to check and then sees the site as that member does.
- Looking only. `signedIn()` in `server/form.ts` refuses every change, and a test makes sure that every action begins there. Connecting Google is refused too.
- Not for another admin and not for a blocked member.
- A red bar stays on top of every page with the member's name, the time it ends, and Leave.
- It ends after 15 minutes. Until admin presses Leave nothing can be saved, so that a form opened as the member cannot be saved to admin's own account.
- It belongs to one login of the admin. That login itself is not changed, and other phones of the admin see nothing of it.
- The log keeps reason, admin, member, beginning and end. The member sees date and reason under Settings.

## Database

`017_admin_log.sql` adds `history.about_id`, a trigger that protects the history, and the table `support_views`.
