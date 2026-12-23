# Log in with Google or a code by email

Task: #143. Google only for now: #153.

## Rules

- A member logs in with Google or with a code of 6 digits sent to their email. No password and no login by phone number for new members.
- The account opens at once, without admin. The mobile number is still asked for, only as a contact.
- A code works for 10 minutes, once, and for 5 tries. At most 5 codes an hour for an address, 40 for an internet address and 400 a day for the site, because Gmail stops at about 500.
- Asking for a code says nothing about whether the email has an account.
- An address that somebody only typed in the past does not open their account. The older account logs in with its password and adds the email in Settings.
- Members with a password keep it, under "I have a password". Admin can still set one for somebody who lost their email.
- An account that waits for admin opens when its member first connects Google or an email.

## Against fake accounts

- After 5 new accounts from one internet address in a day the next ones wait for admin.
- For 7 days a new account opens at most 100 horses, 80 lists and 10 contact numbers a day. Admin is told from 60 horses or 50 lists. The limit ends early once admin has checked the number.
- Nobody proves the mobile number, so a horse that was sold to it goes to admin as a claim first. Accounts that admin approved before count as checked.

## Settings

`MAIL_USER` and `MAIL_PASSWORD` (a Gmail app password). Without them Google is the only way in for new members, and members with a password use "I have a password". Registering with a password comes back only when Google is not set up either. Admin sees the state of both under /admin.

DK decided on 2026-12-23 to start with Google only. Codes by email come later.

## Database

`041_email_login.sql`: a new table for codes and a column `phone_checked`. No member data is removed.
