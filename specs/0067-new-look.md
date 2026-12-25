# New look, a home made for each member, and Discover

Task: #178. DK asked for the simplest and most modern UI, and for members to come back and stay, learning from the best apps and from research.

## What the evidence says

| Finding | Source | Used here |
| --- | --- | --- |
| Large, coloured main buttons are found up to 4 times faster, also by people over 45. Removing words from buttons made it worse. | Google, 46 studies, 18,000 people | One strong action on a screen, always with words |
| Hidden menus lower discovery by more than 20% | Nielsen Norman Group, 179 people | The bar at the bottom stays |
| People like simple pages that look the way they expect | Google Research, first impressions of websites | Known patterns: round farms, rows, one horse a screen |
| Fitting suggestions: without them people watch 4 to 16% less, depending on what replaces them | Netflix, 2 million people, 2025 (a model, checked with an experiment) | "Picked for you" |
| Suggestions from a person's own taste: 29% more podcasts played, but less variety for each person | Spotify, field experiment | Relatives first, then all others |
| A new relative brings people back: 40% open that message | Ancestry, own figures | The reason stands on each horse: "Foal of Ranbanka" |
| Copying a game feature did nothing until it fitted the product. More notifications were not allowed without the head of the company | Duolingo | No points, no streaks, no new notifications |
| Dopamine answers to what is better than expected, not to what was expected | Schultz, review, 2016 | Discover has another order each day; the door shows a real horse |
| More likes, next post about 18% sooner on Instagram | Lindström, 4,168 people, and a trial with 176, 2021 | The owner keeps reading how many members looked (`0060`) |
| Showing ever more of what is clicked can raise time and still drive people away | Cornell, a model without numbers yet | Discover has an end and says so |

## Rules

- **Home**, from the top: search, the followed farms (a ring while the last news is under 7 days old), the door to Discover, all horses and the assistant, first steps, "For you", "Picked for you", "Opened lately", news.
- **Picked for you**: foals, and brothers and sisters by sire or dam, of horses the member saved (counts 3), owns (2) or opened in the last days (1). Never their own, saved, already opened or hidden ones, nor those of a blocked member. A rejected parent does not count. The reason is always shown. Nothing to pick, no such row.
- **Discover** (`/discover`), members only: one horse on each screen, the same order for a whole day. Horses with a photo first, then the closest relatives; what was opened on an earlier day comes last. After the last horse it says so. 12 at a time, and each step counts as one list towards the daily limit (`0051`). Scrolling past a horse does not count as opening it (`0061`).
- **Opened lately**: the last 10 horses the member tapped, from the notes against copying, which are kept for eight days. Only the member sees them; admin looking as a member does not, and gets no reasons drawn from them either. The privacy page says so.
- On a phone the bookmark at the top leads to the saved horses. It takes the place of the person icon, which led to the same page as Settings in the bar.
- A farm without a photo shows its first letters in a colour of its own.
- All tabs of a horse fit a phone of 390 in English.
- No see-through grounds under text: hard to read in the sun and slow on cheap phones. Movement stops when the phone asks for less of it.

## Not done on purpose

No invented numbers, streaks, countdowns or endless page.

## Database

`047`: the time at which a horse was opened, added to the notes that are kept for eight days.
