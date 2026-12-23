# Marwari Studbook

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

The site runs on Vercel and its database on Supabase, both in Mumbai.

1. In Supabase, make a new project for this site alone, in Mumbai. Use a database password of letters and numbers only.
2. Press Connect and copy the **Transaction pooler** address (port 6543). Put the password in place of `[YOUR-PASSWORD]`.
3. In Vercel, import this repository. Before deploying, add `DATABASE_URL` (that address), `ADMIN_NAME`, `ADMIN_PHONE` (10 digits) and `ADMIN_PASSWORD` (10 or more characters), for Production only.

The tables and the first admin are made during the build (`build:hosted`). Every push to `main` then updates the site.

The free plans are for trials: Vercel's is for personal, non-commercial use only, Supabase pauses a project after a week without use, and there are no backups. Move to paid plans before launch.

Supabase also offers the tables through its own web API. Row level security keeps that closed, so every new table needs `enable row level security` and every new view `security_invoker` (see `db/003_shows.sql`).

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
- The model horse, the coats and the logo come from `art/painting.jpg`; `art/coats.py` paints a new coat.
- Verified marks always use words and an icon as well as colour.
- Dark mode, reduced motion, keyboard use and 360 px phones are supported. The site can be installed as an app.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how the code is arranged, and [CONTRIBUTING.md](CONTRIBUTING.md) for how a change goes live.

### Photos in Cloudflare R2 (optional)

Set `R2_ENDPOINT` (`https://<account id>.r2.cloudflarestorage.com`), `R2_BUCKET`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. New photos and reports then go to that bucket. Keep the bucket private: the site checks who may open a file.

### Google login (optional)

In Google Cloud, make an OAuth client of type Web application. Its redirect address is the site address followed by `/auth/google/callback`. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and the button appears. When the site moves to its own domain, add the new redirect address too.

### Login by email (optional)

Set `MAIL_USER`, a Gmail address used only for the site, and `MAIL_PASSWORD`, an [app password](https://myaccount.google.com/apppasswords) of that account, which needs 2-Step Verification. New members then join with a code sent to their email instead of a password, and their account opens without admin. Gmail sends about 500 letters a day.

Photos and reports are stored in PostgreSQL, so one database backup covers everything.

## Backup

`.github/workflows/backup.yml` saves the whole database, photos included, every Monday and Thursday at 2 AM in India. Each copy is restored into a throwaway database and compared before it is kept for 22 days, locked with a password. GitHub sends an email when a run fails.

It needs two secrets in the GitHub settings (Settings, Secrets and variables, Actions): `BACKUP_DATABASE_URL`, the same address as `DATABASE_URL` in Vercel, and `BACKUP_PASSWORD`, at least 12 characters. Without that password nobody can open a copy, so keep it somewhere safe.

To bring a copy back, download it from the run under Actions and unzip it, then:

```
gpg -d backup.tar.gpg | tar x
RESTORE_URL=<an empty database, port 5432> scripts/backup/restore.sh .
```
