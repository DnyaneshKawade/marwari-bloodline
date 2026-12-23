# Bred here

Task: #31

## Problem

The farm that bred a horse gets no credit after it is sold.

## Rules

- The page of a farm has a tab "Bred here": every horse whose breeder is this farm, whoever owns it now. The tab is not shown when it is empty.
- When the dam of a horse is verified and no breeder is on record, the breeder becomes the owner of the dam on the day of birth. If that owner is not certain, nothing is filled in.
- A breeder that somebody entered is never changed by this. The owner can correct it, or clear it, on the Edit page.
- Horses that wait for a check by admin are not shown.

## How

`breederFromDam` in `server/records.ts` runs when a dam becomes verified, at once or by an approval. The owner is found with `damApprover`, the rule that also decides who confirms a dam.

## Database

030 fills in the breeder for horses that already have a verified dam, only where the owner is certain. It removes nothing.
