# Horse and stud farm profiles

Task: #38

## Problem

On a phone the horse profile was one very long page. The buttons to call the owner scrolled away, other photos were near the end, and the owner's tools were spread over the page.

## What the research says

- Buyers trust and choose a listing by its photos ([Airbnb study](https://papers.ssrn.com/abstract=2624181)). Photos come first, full width, one swipe apart.
- Horizontal tabs that hide content are overlooked ([Baymard](https://baymard.com/blog/avoid-horizontal-tabs)). Nothing is hidden: the bar only jumps to parts of the same page, and is labelled so ([NN/g](https://www.nngroup.com/articles/in-page-links-content-navigation/)).
- The main action belongs within reach of the thumb ([UXPin](https://www.uxpin.com/studio/blog/profile-page-ui-design/)).

## Rules

- Horse: photos, name, type, owner, stud service, what is verified, then the parts of the page.
- Call and WhatsApp stay above the bottom bar on a phone, when the owner shows a number.
- The owner is a card with a picture that opens the farm.
- The bar of parts stays under the header and marks the part being read.
- Everything the owner can do is in one panel, "Manage this horse". Visitors never see it.
- Farm: picture, name, numbers that lead to their horses, place, story, horses. The first 24 horses load, the rest on request.
- A long text is folded after six lines.

## Done when

- [x] Photos, parts, contact and tools work on a phone (`site.e2e`: "Profiles").
- [x] No word is cut in any of the eight languages on a small phone (`site.e2e`).

## Left out

Following a farm, likes and comments.
