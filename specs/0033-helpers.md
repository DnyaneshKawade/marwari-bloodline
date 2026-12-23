# Helpers with limited rights

Task: #85

## Problem

Admin cannot check everything alone, but somebody who helps should not get every right.

## Rules

- Helper: approves new members, held horses and show records, and closes reports.
- DNA checker: DNA reports only, and can open a report only while it waits.
- Nobody but admin decides about a horse they own or listed.
- Ownership claims, blocking, passwords, roles, joining horses, the log and looking as a member stay with admin.
- Only admin gives a role, on the page of a member. Blocking a member ends it. Every request reads the role again, so taking it away works at once.
- A helper stays an ordinary member with their own page. Each answer is in the log with their name, and "Admins and helpers" shows them together.
- Helpers get the same notifications as admin, for their own questions only.

## How

`domain/rights.ts` is the one place that says who may answer what; a right has the name of its question. `decide` in `server/actions/approvals.ts` checks it before every answer, `test/rights.test.ts` tests each role with each right, and the browser checks send forged forms.

## Database

`026_helpers.sql` adds the column `people.helps`. No existing data changes.
