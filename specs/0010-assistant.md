# Bloodline assistant

Task: #53

## Problem

People want to ask about a bloodline in their own words instead of opening page after page.

## Decided by DK

- Our own, completely free, with no outside AI service.
- English and Hinglish only. The frame of the page follows the language of the site.
- Bloodline questions only: sire, sired by, dam, baap, maa, foals, siblings, how two horses are related.

## How it works

1. `domain/ask.ts` reads the question: which words are part of the question, which can be a name, and which relation is asked. It holds no facts and is tested alone.
2. Names are looked up by sound, so Laxmi finds Lakshmi. An unknown word beside a name is never ignored: "Sultan Khan" is not Sultan.
3. `server/queries/ask.ts` builds the answer from the records. No model writes anything, so no parent can be invented.

## Rules

- Several horses with the name, or only similar names: the visitor chooses.
- Not recorded, rejected or still checked by admin: the answer says so.
- An ancestor is "Verified" only if every link on the way is.
- Horses that are not public are never found or listed.
- 200 questions a day for each member or internet address. Questions are not saved.

## Done when

- [x] 85 of 100 questions are understood. Two rounds of new questions, asked once before the code was changed for them: 69 of 80. Those and the first 101 are now the test, which allows 3% wrong.
- [x] The browser checks cover an answer in each language, a next question, an unknown name and another subject.

## Left out

Hindi and other scripts, names of owners, "who has the most foals", several relations in one question. A small open model of our own if real questions show that the word list is not enough.
