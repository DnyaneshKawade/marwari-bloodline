# 0069 The chosen design

Task 185. DK chose design H of the sample in maroon on 2026-12-25 and wants the app to look exactly like it, "pixel to pixel", "not inspired, exact!".

## What it is
- **Home** is a feed. Farms with a ring on top, then one post for each piece of news: the horse fills the picture, and what is known about it floats on glass. Save, share and message are on the picture. A question about a parent can be answered between the posts. The feed says when everything new has been seen.
- **Search** opens on a wall of pictures. Typing, or a filter, gives one horse in each line.
- **A horse** has its round picture with foals, show wins and saved, then one sentence with its parents, two buttons, and five tabs: Photos, Bloodline, Foals, Owner, Details. Shows stand under Details, updates under Photos. Old links to #shows, #updates and #results still open the right place.
- **A farm** has the same top, then its horses three in a row.
- **The bar** at the bottom is glass and floats. The page on which one is has a coloured spot.
- **Ask** and the first letter of the member's name are at the top right of the home page (DK, same day).

## Where it differs from the sample, and why
- The sample's switch between designs and colours is not part of the app.
- Ask and the letter take the place of the search sign, since Search is in the bar.
- A filter sign stands in the search box, or the filters could not be reached.
- Parents that are not verified say so in small letters (DK's rule of 2026-12-22).
- What the sample did not have comes below what it had: first steps, notes for the member, opened lately, Discover.
- On a computer the feed is a column in the middle, and the menu stays at the top.
- The look is light on every phone, as in the sample.

## Rules
- Sizes and colours are in app/look.css. Glass is only for what floats; words stand on nearly solid ground.
- "Saved" counts members and never says who.
- Nothing moves for people who asked their phone for less movement, and the glass turns solid for those who asked for less transparency.

## Checked by
Laying the pages over the sample at 390 px and comparing the place, size and colour of each part; the browser journeys; all nine languages at 360 px.
