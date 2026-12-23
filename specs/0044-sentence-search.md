# Search with a sentence

Task: #50

## Rules

- The search box also takes a sentence such as "black stallion in Pune under 25,000", in English, Hinglish or Hindi, also in Devanagari. It becomes filters.
- Names come first. Only when no horse, owner, farm or ID has what was typed is it read as a sentence.
- Every filter that was found shows above the list and can be taken away alone.
- When a word is not understood, or a filter cannot say it ("tallest", "without DNA", "foals of Sultan"), nothing is guessed. The page offers to ask the assistant the same question.
- The filters go down to the district, so a taluka stands for its district.
- Charge, age, height and year of birth can now have any limit, not only the steps in the sheet of filters.

## How

`domain/sentence.ts` uses the reader of the assistant. `domain/devanagari.ts` first writes Hindi in English letters. No AI. `test/sentences.ts` holds more than 100 sentences.

## Not part of this

- Sentences in the other seven languages.

## Database

No change.
