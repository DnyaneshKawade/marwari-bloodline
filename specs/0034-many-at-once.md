# Many answers at once, and lists to download

Task: #88

## Problem

Approving fifty entries one by one takes an evening, and admin has no list of members or horses to work with.

## Rules

- New members, held horses, show records, and the sire and dam questions can be ticked and approved together, 50 at a time. This works for admin, helpers and owners alike, each for the questions they already get.
- Claims, transfers, sales, coverings, reports, DNA and a possible copy of another horse are answered one by one: each needs a paper, a call or a comparison first.
- Only "yes" can be given together. A refusal needs a look.
- Every item keeps its own rule, its own transaction and its own entry in the log. One that fails does not stop the others, and the page says how many were left.
- Members and horses can be downloaded as Excel files, by admin only (not while looking as a member). Each download is in the log.
- The files hold no passwords, no Google account, no private notes and no DNA reports. Text stays text, so a name can never run as a formula.

## How

`server/answer.ts` holds the one way to answer, used for one and for many. `domain/picks.ts` says which questions may go together. `server/queries/download.ts` names each column, and `server/xlsx.ts` writes the file without a library.

## Database

No change.
