# An owner who has not joined is only a name

Task: #206. Follows `0007` (profiles), `0064` ("Uploaded by admin") and `0078` (order of the feed).

Asked by DK, 2026-12-26: a name typed for an owner must not look like an account.

## Rules
- Only members have a page. An owner, earlier owner or breeder who has not joined is a plain name, with the place when it is known and no remark such as "not registered". The name of a member looks like a link, so the two can be told apart. The old address of such a page answers "Not found".
- Nobody can follow them. Follows from before are not counted, not listed and bring no posts. They are not deleted.
- The assistant names them without a link. It still answers questions about their horses.
- The same holds for a member who closed their account.

## Who made the entry
- Under its owner a horse shows "Added by {name}", with a link to that member, when the member is not its owner. A sire or dam that was typed in with a foal has it too.
- Horses from admin keep "Uploaded by admin".
- Only people who are logged in see the name. A visitor and a shared link do not.

## No owner
- With "Someone else's" the name of the owner may stay empty, as it could already for a sire or dam.
- The profile then has no line and no "Owner now" for the owner, rather than "Not known". Earlier owners who are not known are left out of the history in the same way.
- A place typed without a name is kept as the place of the horse.

## Database
No change. The names stay in `people`, without a number and without a login, so that the owner can claim their horses later.
