# A parent that is not known, with the horses behind it

Task: #197.

Asked by DK, 2026-12-25: the sire of a horse is not known, but the grandsire is. So far that needed a made-up horse named "NA" between them, and there would be many of those.

## What it does
- On the page to change a sire or dam: "Sire not known?" with "Name the grandsire" and "Name the granddam".
- The bloodline shows a grey place "Not known" and the named horse behind it. That place is not a horse: no profile, not in search, not in any count.
- It works for the sire's and the dam's side, up to four generations back.
- When the parent is found and added, those behind move behind it, if this member may edit that horse. Otherwise they go, because that horse has a bloodline of its own.

## Rules
- The line is always "Not verified": nobody can confirm a step with an unknown horse in it.
- The horse is not a foal of the ancestor. The assistant counts it among grandfoals.
- An ancestor must be old enough and may not be a descendant.
- Only who may edit the horse can name or remove one. A sire verified by its owner stays protected as before.
- Joining two entries of the same horse moves these lines too, and undo brings them back.

## Stored
`gaps` (051): the horse, the way to the ancestor (`ss` is the sire's sire), the ancestor. The view `ways` gives parents and these lines together, for walking up a bloodline. No existing data changes.

## Found on the way
The search box sent an empty search when the words were typed before the page was listening, seen once in the journeys. It now reads the words from the box itself.
