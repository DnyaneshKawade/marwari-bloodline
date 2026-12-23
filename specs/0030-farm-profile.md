# The page of a stud farm: follow, tabs and a photo grid

Task: #110

## Decided by DK (2026-12-23)

- The page looks like an Instagram profile: picture, numbers, description, buttons, tabs by type of horse, and a grid of photos with the name at the bottom of each.
- The number of followers is always shown, however small. A tap on a photo opens the profile of the horse.
- Message opens WhatsApp with a first message that names the site and the farm. There is no inbox (#111 is on hold).

## Rules

- Tabs: All, Stallions, Mares, Colts, Fillies, Geldings, Owned earlier, each with its number. A tab without horses is left out, except All.
- Horses at stud and horses with a photo come first. The first 24 load, the rest with "See all".
- Message and Call appear only when the owner shows a contact number. The number is then in the page, otherwise nowhere.
- Every approved member can follow any farm but their own. A visitor is sent to log in. Blocked members do not count as followers or as followed.
- Who follows whom is not shown to anybody, only the numbers.
- The owner sees Edit profile and Share profile, and what is still missing on the page.

## How it works

`follows` holds one row for each pair. `farmCounts` in `server/queries/farm.ts` reads every number, `farmHorses` one tab. The tab is in the address (`?show=mare`), so it can be shared and works without a script. The button and the number change before the server answers (`components/Follow.tsx`) and go back if it refuses.

## Not in this task

A list of those followed, and notices about their news (#28). Horses cannot be followed: DK wants Follow for farms only.

## Database

`025_follows.sql` adds the table `follows`. No data changes.
