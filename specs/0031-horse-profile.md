# Horse profile with tabs

Task: #119

## Problem

The horse profile was one long page, unlike the new page of a farm (#110). DK asked for both to be arranged alike, as in social media apps.

## Rules

- Top: round picture, number of foals, verified show wins and age, each opening its tab. Then name, type, colour and ID, the owner, the marks, stud service or the coming foal, and the buttons.
- The marks carry the name of the sire and the dam and open that horse. Not verified looks different and says so.
- Message opens WhatsApp with a first message that names the horse and Marwari Studbook. Message and Call show only when the owner has turned on their number.
- A horse cannot be followed. The Owner tab has the Follow button of the farm.
- Whoever may edit sees Edit, Share and "Manage this horse", folded.
- Tabs: Photos, Bloodline, Results, Shows, Owner, Details. An empty tab is left out for visitors.
- Results: photos with the other parent and the mark of each foal. With more than 12 foals they can be narrowed by type.
- Bloodline: the tree, what is verified, then brothers and sisters, those with the same sire and dam first.

## How

All tabs are in the page from the start (`components/Tabs.tsx`), so search engines find everything. The open one is in the address (`#results`), so links to a part work and Back returns to it. `components/Profile.tsx` holds the top that the farm and the horse share.

Tabs that hide content are easily overlooked ([Baymard](https://baymard.com/blog/avoid-horizontal-tabs)), so parents, DNA, charge and owner stay above them. This replaces the rule of spec 0007 that nothing is hidden.

## Database

No change.
