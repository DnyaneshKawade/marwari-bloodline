# What a visitor sees

Task: #142, first part. Asked for by DK: without a login only a little is shown, and horses are not to be found on Google.

## Rules

- Only members whom admin has approved see the whole studbook (`seesAll` in `domain/access.ts`). A visitor, and an account that still waits, get short pages. What is left out is not sent at all.
- Somebody who waits sees the horses they own or listed in full.
- Home for a visitor: one line, the search, and since #156 a few horses (`specs/0056-visitors-teaser.md`). No counts.
- Search for a visitor: at most five horses and two farms, by their own name or number, with name, photo and public ID. An owner's name does not lead to horses.
- Horse: small photo, name, type, colour, public ID, sire and dam by name.
- Farm: picture, name, district, state, description without phone numbers, number of horses.
- The list with filters, the stud farms, the winners of a fair and the assistant need a login. After it the page that was asked for opens. Only addresses of this site are accepted for that.
- Photos: the large size needs an approved login. The small size stays open, so that shared links have a picture.
- Contact numbers are not in any page or answer. Message and Call ask the server at the tap, for approved members, 40 a day. Admin still sees numbers in the assistant. Numbers that two members gave each other in a covering request stay as they were.
- `X-Robots-Tag: noindex` on horses, farms, share pictures, photos and the assistant. They are not refused in `robots.txt`, or Google could not read the noindex. The sitemap names no horse or farm. Known AI collectors are refused.
- A link sent on WhatsApp still shows the picture and name.

## Not part of this

Limits on pages opened, the alarm for admin, addresses that cannot be guessed, the mark on photos, traps, and the Terms (#142, next parts).

## Database

No change.
