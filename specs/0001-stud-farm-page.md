# Stud farm page and exact location

Task: #1

## Problem

A mare owner looking for a stallion sees a name and a village, and has no reason yet to trust the person behind it. Members typed their place freely, so farms could not be listed by state or district. Google's own maps service needs a billing account, and everything here must stay free.

## Rules

- A place is state, district, taluka and village, chosen from lists. Typing a village or PIN code fills in all four. ([Baymard](https://baymard.com/blog/zip-code-auto-detection): detecting the area from the code saves typing on phones, and people must be able to correct it.)
- A village that is not in the list can be typed. For distances it counts as the main town of its taluka.
- Rajasthan has today's 41 districts.
- A member can add a photo of the farm, the year it began, a few lines, and a Google Maps link. Three buttons begin a sentence about their story, bloodlines and visits. (A [study of Airbnb hosts](https://s.tech.cornell.edu/assets/papers/ma2017airbnb.pdf) found that longer profiles, and those covering more subjects, are trusted more, and that hospitality, origin and work are the best subjects.)
- The exact place of a farm is public only if its owner adds the link. Only Google Maps links are accepted.
- Numbers that are zero are not shown.
- The owner sees which parts of the page are still missing.
- Farms can be listed by state and district.
- A new member who waits for admin can fill in details but cannot add a photo yet.

## Done when

- [x] A PIN code fills in the district, taluka and village (`site.e2e`: "a PIN code fills in").
- [x] A typed village is kept (`site.e2e`: "a typed village is kept").
- [x] Only a Google Maps link is accepted (`studbook.test`, `site.e2e`).
- [x] A visitor sees the photo, story, year, place and way to the farm (`site.e2e`: "farm page tells its story").
- [x] Farms can be listed by state (`site.e2e`: "farms by state").
- [x] Members who joined earlier keep their village when the new list arrives (tried by hand on a copy of the older version).

## Left out

More than one farm photo, reviews of farms, and talukas checked against the government's own list outside Rajasthan.
