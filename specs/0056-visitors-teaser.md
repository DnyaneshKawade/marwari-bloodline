# Visitors see a little, then "Log in to see more"

Task: #156. Asked for by DK, who wants it as on Instagram.

## Rules

- Home for a visitor: the search, then the 8 newest horses, those with a photo first. Everybody gets the same ones, so asking again brings nothing new. After them comes a blurred part and the request to log in.
- Farm: up to 6 of its horses in the same way.
- A horse in these lists is a small photo and a name. Sale, stud service and owner are not sent.
- Horse: one large clear picture, name, type, colour, sire and dam, then the closed tabs and a blurred part.
- The blurred part is always the same painted horse. Real photos, names and counts are never sent and blurred, because anybody can take a blur off.
- The request has the Google button first. "Log in" is for members with a password.
- A sheet from the foot of the screen asks the same: at a tap on a closed tab, and by itself once on each page, when the visitor scrolls to the blurred part. Never on arrival, and it can be closed.
- After the login the page that was asked for opens, also when the account is new.
- Search, limits, noindex and everything else in `specs/0049` stay.

## A horse that a member shares

DK: whoever gets a horse by WhatsApp, a link or a QR code sees its details, bloodline and profile well, so that sharing it is good marketing. Going further asks for a login.

- Horses are numbered 1, 2, 3. A full page behind the number would let anybody copy the studbook. So "Share", the shared picture and its QR code add a code to the address (`/horse/9?s=...`). The server signs it for each horse with the site's private key (`server/share.ts`). A wrong code, or none, gives the short page.
- An address copied from the browser has no code.
- The preview picture of a link never carries the code. The picture route puts it into the QR code only when it was asked with the right one.
- Shown: photo, name, type, colour, sire and dam with their marks, DNA mark, stud service and sale with the price, stud farm with its district, three generations, photos in the small size, 4 foals, 4 show records, details and the owner's text with telephone numbers taken out.
- Asks for a login: any other horse, more generations, foals and show records, Message, the farm. The numbers of other horses are not in the page.
- Never sent: telephone numbers, the typed address, the microchip, the DNA report, the name of an owner who is not a member.
- It does not count towards a visitor's daily limit, because it opens one horse only and many phones share one internet address.
- Members get the full page at the same address.

## The login is in sight

DK: somebody new must see the login right away. Every page of a visitor has a filled "Log in" at the top right, also on a phone. The home has "Continue with Google" under the search. On a phone the language choice is only its sign there.

## Database

No change.
