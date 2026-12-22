# Height

Task: #18

## Problem

Breeders and fairs speak of height first, and the register could not record it.

## Rules

- Height is in inches at the withers, from 20 to 80, with up to two decimals. The profile also shows centimetres.
- The day it was measured is optional, and cannot be before the birth. A foal grows, so the profile shows that day.
- Search has six ranges. Several can be chosen.

## Done when

- [x] It is entered while adding or editing, and shown (`site.e2e`: "Height").
- [x] Impossible heights are refused (`height.test`).

## Left out

Checking the height by admin. A height proven at a fair comes with the fairs calendar (#26).
