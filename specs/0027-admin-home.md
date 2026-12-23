# The admin page

Task: #84

## Rules

- `/admin` is for admin only and in English. Settings leads to it.
- It shows what waits by kind, with the age of the oldest where its date is stored. The sum is always the number on the bell, and each line opens the first question of its kind under Approvals.
- New members, horses and photos of the last eight weeks, from Monday to Sunday in India. A week opens the activity log for those days. A stud farm is a member, so farms are not counted apart.
- Storage used out of the free 500 MB, the last backup, the last daily run and whether Google login is on.
- A warning appears from 80% of the storage, when the last backup is 5 days old, or when the daily run is 2 days late. The storage warning also stands under Settings.

## How it works

- `domain/admin.ts` holds the limits and the warnings, `server/queries/admin.ts` the counts.
- The backup job writes the time in `backup_done` once the copy is stored. If that fails, the backup still counts and the job shows a warning.

## Database

`022_backup_done.sql` adds the table `backup_done`.
