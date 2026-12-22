# How Marwari Studbook is built

One Next.js application and one PostgreSQL database. A small team can run it, and each part below can be replaced without touching the others.

| Folder | What it holds | May use |
| --- | --- | --- |
| `domain/` | The rules of the studbook: who approves a foal, pregnancy dates, inbreeding, charges, distances. Plain functions, with no database and no framework. | nothing else |
| `server/queries/` | Reading from the database, one file per subject. | `domain`, `server/db` |
| `server/actions/` | What a form does, one file per feature. Checks who is asking, then writes in one transaction. | `domain`, `server` |
| `server/` | Shared parts: login, form values, records, uploads, decisions, file store. | `domain` |
| `components/`, `app/` | What people see. | `domain`, `server` |
| `db/` | Numbered migrations. A migration that has run is never edited; add the next number. | |

## Patterns, and why they are here

- **Rules apart from storage.** `domain/` can be tested in a second, and the same rule serves a page, a form and a script.
- **One handler per decision** (`server/decisions.ts`). Every yes or no goes through a table of handlers. A new kind of approval is one new entry.
- **File store behind an interface** (`server/store.ts`). Photos stay in the database until the `R2_*` variables are set, then new ones go to Cloudflare R2. Older photos keep working from where they are.
- **One transaction for each change**, with the horse locked, and a line in `history` saying who did what.

## Data structures and algorithms

- **Bloodline as a graph.** A horse has at most one sire and one dam, and a loop is refused when a parent is added. Ancestors are read with one recursive query.
- **Inbreeding** (`domain/inbreeding.ts`) is Wright's coefficient, found through kinship. Each pair of ancestors is worked out once and remembered, so 40 generations of full brother and sister pairings take a moment instead of 2^40 paths.
- **Nearby** (`server/queries/places.ts`) first cuts a box out of the list of villages, then measures the distance of what is left.
- **Names** are compared by a key that treats Raja, Raaja and RAJA alike. Name search uses a trigram index, place search a prefix index.

## Privacy

- The login number is never public. A member can choose to show a contact number.
- The map knows villages, not farms. A farm's exact place is public only when its owner pastes a Google Maps link. The phone's location is rounded to about 1 km and is not saved.
- Photos are saved again on upload, which removes the hidden location inside them.
- New tables need `enable row level security` and new views `security_invoker`, or Supabase would offer them through its own web API.

## Places

`db/places.tsv.gz` lists about 165,000 villages, towns and post offices of India, made from India Post's PIN code directory and GeoNames (CC BY 4.0). Points far from the rest of their district were replaced by the middle of their PIN code. The talukas come from an older India Post list (npm `india-pincode-lookup`, MIT). For Rajasthan, today's 41 districts and their tehsils are used, and a village goes to the tehsil India Post names or else to the nearest headquarters, so a village near a border can be in the wrong tehsil. The line number is the id, so add new places only at the end.
