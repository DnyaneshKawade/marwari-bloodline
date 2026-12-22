# Marwari Bloodline

A public register of Marwari horses: bloodline tree, foals, owners and DNA marks.

## Run it

Needs Node 22.18 or newer and PostgreSQL 16 or newer.

```sh
npm install
cp .env.example .env            # set DATABASE_URL and SITE_URL
set -a; . ./.env; set +a
npm run migrate
ADMIN_PASSWORD='10+ characters' npm run make-admin -- 9876543210 "Full name"
npm run dev                     # http://localhost:3000
```

`npm run demo` fills an empty database with made-up horses, to look at the design.

`npm run build && npm start` runs the production version. It must be served over HTTPS, because the login cookie is secure-only.

## Put it online

`render.yaml` sets up the website and database on Render. Open `https://render.com/deploy?repo=` followed by this repository's address, and enter the first admin's name, mobile number and a password of 10 or more characters. Every push to `main` then updates the site.

The free plan is for trials only: the site sleeps when unused, and the free database is deleted after 30 days (plus a 14-day grace period) and has no backups. Move both to paid plans before real records go in.

## Checks

- `npm test`: bloodline rules, no database needed.
- `npm run typecheck`
- `npm run e2e`: main journeys in a browser, against a running site with an **empty test database**. Set `SITE_URL`, `ADMIN_PHONE`, `ADMIN_PASSWORD`, and `CHROME` (path to a browser).

## Rules

- Sire and dam names show at once. Each has its own mark: owner verified or not verified.
- The sire is confirmed by the stallion's owner **on the covering day**, the dam by the mare's owner **on the day of birth**. With no covering date, the possible window (315 to 388 days before birth) is used, and admin decides if the owner changed inside it.
- DNA verified needs a report. Admin checks it. Only the owner and admin can open the file.
- A member can list someone else's horse. It shows the owner's name and "Listed by". The real owner can claim it later.
- Likely duplicates stay private until admin checks them.
- New members can add horses only after admin approves them.

## Design and speed

- Pages are built on the server and send little JavaScript. A page starts loading when a finger touches its card.
- Search runs while typing and uses trigram indexes. The current owner is stored on each horse by a database trigger.
- Each photo has a small copy for lists. Hidden photo details, such as location, are removed.
- Verified marks always use words and an icon as well as colour.
- Dark mode, reduced motion, keyboard use and 360 px phones are supported. The site can be installed as an app.

The rules are in `lib/rules.ts`, every change goes through `lib/actions.ts`, and the `history` table keeps who changed what.

Photos and reports are stored in PostgreSQL, so one database backup covers everything.
