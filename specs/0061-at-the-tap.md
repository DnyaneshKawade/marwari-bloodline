# The horse opens at the tap

Task: #163.

- A tap on a horse shows its picture, name, type and colour at once, where the page will have them. The phone draws this from the card, without asking the server. The rest follows when the page comes, and nothing moves.
- Only for who gets the full page. A visitor's short page looks different, so it keeps the moving line.
- A page is loaded at the tap, never before. Until now a card loaded its page as soon as a finger touched it, also while scrolling. Each touch counted against the daily limit (`0051`) and in the number that owners read (`0060`).
- The picture no longer flies from the card to the page, because it is there already.

## Why not the way Next.js offers

Its outlines have to be loaded for every horse in sight, one call to the server for each, and they know neither the name nor the picture. They remain open for pages that are reached without a card.

## Database

`045_tapped.sql`: marks the notes made from now on, so that the number for owners leaves out the earlier ones. Nothing is removed.
