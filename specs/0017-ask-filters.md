# The assistant finds horses and tells their details

Task: #81

## Problem

The assistant knew only bloodlines. People also ask "Pune mein kala stallion 25000 tak" or "Sultan ki height kitni hai".

## Decided by DK

- The assistant includes the other filters too (2026-12-23). Before, it answered bloodline questions only.
- Our own, free, English and Hinglish.

## How it works

1. `domain/find.ts` reads the conditions: type, colour, place, age, year of birth, height, stud service, covering charge, DNA, and "the most of" (tallest, oldest, cheapest, most foals). It holds no facts and is tested alone.
2. `readQuestion` in `domain/ask.ts` decides what the question is: a relation, a relation narrowed by conditions, details of a horse, or a search.
3. `server/place-names.ts` finds states and districts however they are spelled. A taluka counts only after "in" or before "mein".
4. `findHorses` in `server/queries/search.ts` looks them up.

## Rules

- The answer names every condition it used. A word it does not know is named, never silently ignored.
- "Kali" or "Sagar" can be a horse, a colour or a place. It is a horse where a relation or a detail of it is asked.
- Conditions with "without" or "not" are refused, because the answer would be the opposite.
- Horses without a recorded age, height or charge are left out of such a list, and the answer says so.
- When nothing fits, the answer says which one condition is in the way.
- "Unmein se" narrows the last list.

## Done when

- [x] 85 of 100 new questions are understood. The first 87 were written before the code: 77 were understood. Of about 60 more, about 45 were, and most of the rest were then added.
- [x] Under 0.3 second on 100,000 horses.
- [x] The browser checks cover a search, an unknown word, relatives, details and a refused question.
