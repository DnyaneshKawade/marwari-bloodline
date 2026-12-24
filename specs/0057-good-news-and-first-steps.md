# Pictures for good news, and the first steps of a new member

Task: #157, its first three points and the numbers for admin. The studies behind them are named in the task.

## Pictures for good news

- For the owner, the page of a horse lists what is worth sharing: a new foal, a win at a show, DNA verified, or sire and dam verified.
- Only what the studbook has checked counts. A show result must be verified, and "Fourth or consolation" is not a win. The three newest wins are listed.
- A foal is new for 400 days, with a full date of birth, and not when it has died.
- DNA verified stands for the parents too, so only one of the two is offered.
- Each makes the usual tall picture with a gold band that names the news. Its address names the news, and the server checks that it is still true. If not, the plain picture comes.
- For a week after admin verified a win or the DNA, the home of the owner says so under "For you". No notification is sent for it.

## First steps

- Five steps on the home: account opened, name and place given, first horse, a photo, a horse shared. The first two are true for everybody who has registered.
- Only the next step is a button. The list goes away when all is done, or 60 days after joining. Admin does not see it.
- For the last step we keep the day of the first share, not the horse or the receiver. The privacy page says so.
- No streaks, no countdown, no invented numbers.

## Thanks

- After the first horse, the page thanks the member. Not for a horse that waits for admin.
- When the sire is recorded and has other foals, it says how many foals he now has in the studbook.

## Numbers for admin

- On the admin page: joined in 30 days, a horse within 7 days, back after 30 days, shared a horse, notifications on. A share is counted only among members who have been here long enough.
- For "back" we keep the last day a member opened the site, one date. The privacy page says so. Admin looking as a member does not count.
- Not counted: who joined through a shared link. That needs a cookie for visitors.

## Database

`db/043_seen.sql` adds the last day a member opened the site, begun with the last login.

`db/042_first_share.sql` adds the day of the first share to people.
