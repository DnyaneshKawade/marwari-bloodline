# Requests for a covering

Task: #80

## Rules

- A stallion that is available for stud service has the button "Request a covering". A visitor logs in first. The owner does not see the button on their own stallion.
- A member picks one of their own mares of at least 30 months, and may add a wished day, a message and their number.
- The stallion owner is asked under Approvals and by notification. Only they can answer, not even admin. They may add words and their number.
- The mare owner sees the state at `/requests`, which is linked in Settings, and gets a notification when it is answered. Until then they can take it back.
- An accepted request waits at the top of the covering register of the stallion. The owner adds the date once the mare is covered. The mare owner then confirms it as before.
- A request is not a covering. It changes nothing on the public pages.

## Phone numbers

A number shows only to the other side, and only if its owner ticked it for this request or shows it to everyone. A declined request shows none.

## Against spam

At most 10 requests without an answer and 10 a day for each member. One open request for each mare and stallion. A declined one can be repeated after 30 days. Requests of blocked members are not shown.

## When things change

- When the mare or the stallion is sold, its requests are deleted, because they were between the old owners.
- When two entries are joined, requests move to the one that stays.
- When an account is closed, its requests are deleted.

## Database

`034_covering_requests.sql` adds the table `covering_requests`.
