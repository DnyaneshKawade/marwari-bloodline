# Members: search, one page each, notes and a reason for a block

Task: #86

## Rules

- `/members` finds a member by a part of the name, farm, place, email or phone number, by status and by district. 50 on a page, newest first.
- `/members/[id]` shows the account, the last login, horses owned and listed, photos, approvals waiting for them, reports by others about their horses, private notes, and everything admin can do with the account.
- A block needs a reason. The member reads it after the right password or a confirmed Google login, and never before, so that a stranger learns nothing. A block ends every login at once. Unblocking removes the reason.
- Notes are for admin only. The log says that a note was written or removed, not what it said.

## How it works

- Notes have their own table, and only `server/queries/members.ts` reads it.
- After a Google login the reason travels in a short cookie, because text in the address could be written by anybody.
- The last login is noted when a login begins. For members from before this change it is worked out from their open logins.

## Database

`023_members.sql` adds `last_login` and `block_reason` to `people`, and the table `member_notes`.
