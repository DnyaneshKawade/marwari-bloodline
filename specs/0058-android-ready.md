# Ready for the app stores: report, block, delete

Task: #155. Google Play and the App Store ask for these of every app in which members write.

## Report a member

- At the end of the page of a farm. Reasons in a list, and words if needed. One open report per person and member, ten a day at most.
- Only admin reads it, not the helpers. It stands under Approvals, on the page of the member, and comes as a notification.
- The reasons for reporting a horse have one more: "Offensive photo or words". It covers updates too.

## Block a member

- Any member can block another one, never admin or an owner who has not joined.
- Neither sees the updates of the other, follows them, opens their number or asks them for a covering. Follows and open covering requests between the two end.
- Horses, bloodlines, approvals and sales stay as they are. A studbook with holes would be of no use.
- The blocked member is not told. What they try is answered as if the number were hidden or the stallion not available.
- Settings lists who is blocked, with a button to take it back. Unblocking does not bring back the follows.

## Delete the account

- A member deletes their own account on `/delete-account`, after a tick. Before, only admin could do it. What goes and what stays is in `0042-close-account.md`, and stands on the page.
- The page opens without a login, because the stores link to it. To delete, one has to log in.
- The account of admin cannot be deleted there.

## Icon

Nothing to change: the ring of the logo is 76% of the icon, inside the 80% that Android never cuts.

## Still to do for Android

The signing key, `/.well-known/assetlinks.json`, the app file, and a test on a real phone.

## Database

`db/044_blocks.sql` adds the tables `blocks` and `member_reports`.
