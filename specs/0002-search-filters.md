# Search filters and horse words

Task: #12

## Problem

A breeder looks for "a Nukra stallion at stud in Jodhpur", and could only search by name. The site also said male and female, which no horse person says.

## Rules

- The site says stallion, mare, colt, filly or gelding. Under four years a horse is a colt or a filly; the birth date decides.
- The owner can mark a stallion or colt as a gelding. It leaves the stallions at stud, cannot be chosen for a covering or a pairing, and keeps its earlier foals.
- Horses can be narrowed by type, state, district, age, colour, at stud and DNA verified, together with a name.
- The place of a horse is the place of its owner. Lists go down to the district only (DK, 22 Dec 2026), and only offer places that have horses.
- Colours are chosen from the pictures of the model horse.
- The page shows how many horses match, and each filter in use can be taken away with one press.
- The address of the page holds the filters, so a list can be shared on WhatsApp.

## Done when

- [x] Filters combine, show a count and can be removed (`site.e2e`: "filters ...").
- [x] Unknown words in the address are ignored (`search.test`).
- [x] A gelding is called a gelding and cannot stand at stud (`rules.test`, `site.e2e`).
- [x] No page says male or female.

## Left out

Sorting, saved searches, and filters by covering charge.
