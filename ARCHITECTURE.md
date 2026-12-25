# How Marwari Studbook is built

One Next.js application and one PostgreSQL database. A small team can run it, and each part below can be replaced without touching the others.

| Folder | What it holds | May use |
| --- | --- | --- |
| `domain/` | The rules of the studbook: who approves a foal, pregnancy dates, charges, distances. Plain functions, with no database and no framework. | nothing else |
| `server/queries/` | Reading from the database, one file per subject. | `domain`, `server/db` |
| `server/card.ts`, `server/fonts/` | The picture of a horse to share, made on the server. | `domain`, `server/uploads` |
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
- **The order** of the home feed and of the photos in Search is made in three steps: SQL collects a limited number of candidates through indexes, `domain/rank.ts` scores them, and a last step spreads farms and kinds. Spec 0078.
- **Names** are compared by a key that treats Raja, Raaja and RAJA alike. Name search uses a trigram index, place search a prefix index. Discover takes a part of the studbook that changes every day from its own index, so its work does not grow with the number of horses (`specs/0072-big-studbook.md`).

## Privacy

- The login number is never public. A member can choose to show a contact number.
- A farm's exact place is public only when its owner pastes a Google Maps link.
- Photos are saved again on upload, which removes the hidden location inside them.
- New tables need `enable row level security` and new views `security_invoker`, or Supabase would offer them through its own web API.

## Duplicates

`server/joins.ts` makes one horse of two and can take it back. The rules are in `specs/0026-joins.md`. A new table that points at a horse has to be added there.

## Notifications

`server/notify.ts` sends them after a save and once a day, without an outside service. The rules are in `specs/0025-notifications.md`.

## Places

`data/areas.json` lists the states, districts and talukas of India (5,568) with the point of each main town. It is part of the code, not of the database. Made from India Post's directory, GeoNames (CC BY 4.0) and an older India Post list of talukas (npm `india-pincode-lookup`, MIT); Rajasthan has today's 41 districts. The address is typed by the member. The tables and columns `places` and `place_id` are no longer used.

## Languages

`languages/xx.json` holds one sentence per line, with the English sentence as the key. A page asks for `t('English sentence')`: `getT()` on the server, `useT()` in the browser. A sentence with no translation is shown in English. `test/language.test.ts` reads every `t(...)` in the code and fails when a language misses one, so a new sentence needs all seven translations. Only English uses horse words such as stallion and mare; the others use everyday words.
