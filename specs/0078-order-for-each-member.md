# The order of the home feed and of the photos in Search

Task: #201. DK, 2026-12-25: "Build a strong fb, insta type logical algorithm. Study well, study deep and then do it."

## What the big ones do
- **Instagram, feed:** what you did, then the post, its author and your history with the author. It avoids many posts of one person, or many suggested posts, in a row ([Instagram](https://about.instagram.com/blog/announcements/instagram-ranking-explained)).
- **Instagram, Explore:** several sources give candidates, they are scored, and a last step spreads the authors ([Meta](https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/)).
- **Facebook:** starts with what is new since the last visit, scores by adding up signs, then mixes the kinds ([Meta](https://engineering.fb.com/2021/01/26/ml-applications/news-feed-ranking/)).
- **A warning:** an audit of Twitter found that ranking by reactions alone pushed angry posts that people did not prefer ([arXiv 2305.16941](https://arxiv.org/abs/2305.16941)). So taps are one sign among several here.

They learn their weights from billions of taps. We have few members, so our weights are set by hand in `domain/rank.ts`. They are a first guess, to be corrected from real use.

## Home
1. **Collect:** the latest 200 entries of followed farms, at most 100 of one farm, and posts of up to 24 other farms, first those whose horses the member liked.
2. **Score:** all parts are multiplied.
   - The farm: how often the member opened or saved its horses, or asked for a covering.
   - The horse: a relative of one they own, saved or opened.
   - The kind: show win and foal 3, update 2.5, photo 2, a mere new entry 1. A real photo counts 1.5 times.
   - Colour and type, lightly.
   - New since the last visit counts double. A visit ends after 30 minutes.
   - A farm in its first month counts 1.4 times, so that new members are seen.
   - Age: half after five days.
3. **Take turns:** a farm that was just shown waits, a horse is not repeated soon, and the kinds change. One farm that adds thirty horses no longer fills the page.
4. **Mix:** one suggested post after every four of followed farms, marked "Suggested for you", never two together. The end is still said.

The page of a followed farm list (`/following`) stays newest first.

## Search, without words or filters
1. **Collect,** only horses with a photo: relatives of liked horses, followed and liked farms, horses that at least two members opened in the last seven days, the newest, and a part of the studbook that changes every day.
2. **Score:** the same signs for farm, horse, colour and type, then popularity, newness, verified parents, DNA, show wins, and a daily draw so that the page is new each day. Known horses stand later.
3. **Take turns** by farm and colour. The first 240 are chosen like this; all others follow as before, each horse once.

With words or a filter the order stays: photo first, then the youngest.

## Limits
- The order never shifts by waiting or scrolling: age only halves, and what was opened today counts tomorrow. It can shift at midnight, or when somebody adds a horse at that moment.
- No page sorts the whole studbook. With 100,000 horses on the test computer: Home about 0.15 s, Search about 0.25 s.
- No likes, comments or comparing. Admin who looks at the site as a member does not get an order made from what that member opened.
- `/privacy` says what the notes are used for.
