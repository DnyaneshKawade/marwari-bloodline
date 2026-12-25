# Levels and badges

Task: #186. DK asked for levels or badges by contribution, like Reddit karma, strong enough that people come back.

## What the studies say

- Badges can raise activity: a trading site saw more offers, trades and comments in the year with badges (Hamari 2017, 2,989 users, one year against another, not drawn by lot).
- Recognition lasts longer than the moment: Wikipedia editors who got an award stayed 60% more productive over 90 days (Restivo and van de Rijt 2012, 200 of the most active editors).
- Not everybody reacts: about 21% of 6,916 Stack Overflow users clearly worked towards a badge, 42% not at all (arXiv 2002.06160).
- Effort drops after a level is reached, and the push is weaker at higher levels (Goes, Guo and Lin 2016). So the next level shows at once.
- People speed up as a goal comes near (Kivetz 2006). So the way that is left is always shown, and the first levels are near.
- Points invite cheating: friends voting for each other on Stack Overflow (arXiv 2111.07101).
- Daily streaks made GitHub users work on weekends and add single contributions just for the counter; it stopped when the counter went (arXiv 2006.02371).

## Rules

- Points and levels are in `domain/levels.ts`. They are counted from the records at each view and never stored, so a removed record takes its points along.
- Points only for what makes the studbook better: nothing for logins, time on the site, likes or shares.
- Work that nobody checks brings 150 points at most. From "Top contributor" on, records confirmed by others are needed. A sire or dam that the member confirmed for the own foal does not count.
- An answer to an approval counts the same for yes and no.
- Members see the level and badges of others, not their points. No list of the best, no rank, no streak, no countdown, no loss for staying away.
- A level never uses the green of the checked marks, and says that it is no check of the farm or its horses. Admin has no level.
- A new level shows once under "For you" on the home, until the member opens the page.

## Known limit

Two people who confirm each other's false records can still collect points. Admin can block them; watch it when real members are in.

## Database

`048_levels.sql`: `people.level_seen`, the highest level of which the member has been told.
