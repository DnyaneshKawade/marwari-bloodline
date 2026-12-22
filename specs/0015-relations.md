# Names of relations

Task: #70

## Rules

- Every card in the bloodline names the relation: sire, dam, grandsire, granddam, great-grandsire, great-granddam, and one more generation. Other languages use their own words, such as dada, nana and pardada.
- The assistant knows the same words in English and Hinglish, and also: grandsons and granddaughters (pota, poti through a son; nawasa, nawasi through a daughter), great-grandchildren (parpota), and the brothers and sisters of the parents (chacha, bua, mama, mausi, uncle, aunt).
- Asked how two horses are related, it gives the relation in both directions, and says uncle, aunt, nephew, niece or cousin where that fits.

All names are in `domain/relation.ts`, which knows no database.
