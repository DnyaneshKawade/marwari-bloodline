# Backup

Task: #17

## Problem

The free database has no backup. A studbook that loses its records loses its trust.

## Rules

- Twice a week, and on request, the whole database is saved with the photos in it.
- A copy counts only after it was restored into an empty database and every table was the same.
- A copy is locked with a password that only DK has (AES-256). GitHub never keeps an open copy.
- Restoring refuses a database that has tables.
- A failed run sends an email.

## Done when

- [x] Saving, restoring and comparing works (`check.yml` does it on every change).
- [x] The first copy of the live database is made, after DK has added the two secrets.

## Left out

Photos in R2, once they are there (#7). Copies outside GitHub.
