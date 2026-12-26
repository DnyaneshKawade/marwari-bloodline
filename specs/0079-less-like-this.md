# "Show less like this" on a post

Task: #203. DK, 2026-12-26: "pehla is doable", on the first idea taken from public GitHub projects. X uses "not interested" as a negative sign in its feed ([x-algorithm](https://github.com/xai-org/x-algorithm)). Only the idea is used, no code.

- Each post of the home feed has three dots, with "Show less like this". One line stays in its place, with "Undo".
- The horse goes at once from the feed, from the photos in Search and from the suggestions. A search by name or with filters still finds it.
- From the next day its farm counts half, down to an eighth after three presses, and the kind of post a little less. A farm that is not followed is not suggested again. The order of the posts around it does not change on the same day.
- It ends after 180 days. Settings, "Seen less", brings each horse back earlier. Nobody is told, and admin who looks as the member does not see it.
- Table `show_less`, one row for each member and horse. It goes with the account and moves with a horse that is joined with another.
