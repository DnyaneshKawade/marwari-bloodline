# Horses for sale

Task: #25. The Terms page, which had to be live first, already says that we take no part in a sale and take no money for it.

## Rules

- The owner, or admin, marks a horse for sale on its Edit page. Price in rupees and a note are optional. Without a price the page says "Ask the owner".
- The profile shows it to members. A visitor who is not logged in does not see it. Message opens WhatsApp with a question about buying, unless the stallion also stands at stud.
- The list of horses has the filter "For sale", which shows the price on each card. Tiles say "For sale".
- A horse with a new owner, a late horse, and the horses of a closed account are no longer for sale.
- When two entries are joined, admin chooses between them as with stud service.
- The price is in the log of admin and not in the public list of changes.

## Not part of this

Questions to the assistant about horses for sale, and a filter by price.

## Database

`039_for_sale.sql`: three new columns, all empty at first, and the view of horses made again with them.
