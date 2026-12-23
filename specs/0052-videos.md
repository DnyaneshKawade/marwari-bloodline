# Videos from Instagram, YouTube and Facebook

Task: #76.

## Rules

- The owner of a horse, or admin, can add 3 links on its Edit page. A member can add 3 for the farm under My details.
- Only links to one public post or video on Instagram, YouTube or Facebook are accepted (`domain/videos.ts`). The rest of the link, which names the person who shared it, is cut off. Links to profiles are refused.
- Only the address is kept, never the video.
- Nothing is asked of the other site before the tap. Then the video plays inside the page. Short share links of Facebook and Instagram cannot be played inside, so they open on their own site.
- From outside it cannot be seen whether a video still exists. A line below the player says that it may be removed or private, with a link to the site.
- Videos are shown in the Photos tab of a horse and at the end of a farm page, to members only.
- They stay with a horse when it is sold, move when duplicates are joined, and those of a farm go when the account is closed.

## Database

`038_videos.sql`: a new table. Nothing existing changes.
