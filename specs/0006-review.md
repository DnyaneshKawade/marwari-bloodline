# Corrections, limits and names spelled by ear

Task: #44

## Problem

A review of the whole code found dead ends (a wrong parent, type or horse could never be corrected), questions that nobody could answer, missing limits, and a search that needed the exact letters.

## Rules

- The owner can take away a sire or dam that is not verified, or that they verified themselves. After another owner has verified it, only admin can. A verified DNA report must then be checked again.
- The type can be changed. A horse with foals or coverings cannot change between stallion or colt and mare or filly. A horse that no longer fits stud service leaves it.
- A horse without foals or coverings can be removed by its owner, or by whoever listed it while its owner is not a member. Its history line stays.
- Questions for a blocked member go to admin.
- A mare is shown in foal until 388 days after covering, or until her foal is added.
- One horse has at most 5 DNA reports. One member adds at most 40 horses in 15 minutes.
- A profile shows 12 foals first, and the rest on request.
- Names have a second key by sound (`sound_key` in the database): Veer and Vir, Toofan and Tufan are the same. It is used for similar names when nothing matches, and to stop duplicates.

## Done when

- [x] Corrections work and are refused where they must be (`site.e2e`: "Mistakes can be corrected").
- [x] A name spelled by ear is found (`site.e2e`).
- [x] With 100,000 horses every query of a page stays under 0.1 second on the test machine.

## Left out

Merging two entries of the same horse.
