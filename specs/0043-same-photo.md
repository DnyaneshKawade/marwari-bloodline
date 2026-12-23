# The same photo on two horses

Task: #52

## Problem

A photo of a famous horse can be put on another one.

## Rules

- Admin sees when the same picture is on two different horses, on the page Duplicate horses, with a line on the admin page. Members see nothing, and nothing is removed by itself.
- It is found again after it was made smaller, saved again, made lighter, sent through WhatsApp, or cut by up to 15% on a side.
- "This is fine" puts a pair away for good. Two photos of one horse are never shown.
- A photo turned round like in a mirror, or of which only a small part was used, is not found.

## How

Each photo gets a grey copy of 32 x 32 dots, about 1 KB. To compare two, one is cut at its edges in many ways until it fits the other best (`domain/photo-print.ts`). No AI and no outside service.

New photos are compared once a day and when admin opens the page, never while a member waits. Photos from before get their copy in the same rounds.

## Measured

On 999 photos of horses from the public COCO set, 2026-12-23. Border: 0.93.

| Test | Result |
| --- | --- |
| 498,501 pairs of different photos | 1 found, and that is one scene taken twice within seconds. The next highest had 0.90 |
| 300 made small and saved at low quality | 300 found |
| 300 cut by up to 15% on each side | 300 found |
| 300 made lighter | 299 found |

## Database

033 adds `files.print`, `files.compared` and the table `same_photos`.
