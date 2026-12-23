# Covering register

Task: #21. The certificate in the first plan is dropped: records are seen only on the site (#100).

## Rules

- The owner of a stallion writes down which mare was covered on which day, at `/horse/{id}/coverings`. The mare can be chosen from the register or added.
- The owner of the mare on that day is asked under Approvals. Until then it says "Mare owner not verified".
- When the mare's owner says that she is in foal and the stallion's owner approves, that covering is written into the register too. If it is already there, it needs no second approval.
- Only the owner on the day of the covering can write it down. It cannot be older than 13 months, and both horses must have been old enough.
- A foal of a confirmed covering has its sire verified without a new question, when its dam is verified and it is born within 45 days of the expected day. This also works when the covering is confirmed after the foal was added.
- The register is seen only by those who may edit the horse. A mare has the same page, without the form.
- A confirmed covering stays. Until then the stallion owner can remove it; after that only admin can.
- When a mare is sold, open questions go to whoever owned her on that day.

## Database

`019_coverings.sql` adds the table `coverings` and copies the confirmed coverings of mares now in foal. `pregnancies` stays as it is: it says which mare is in foal now.
