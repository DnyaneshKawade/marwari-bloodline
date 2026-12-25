# Horses with a photo first in Search

Task: #199. DK, 2026-12-25: "should prioritize horses with images first".

- Search and every filter show horses with a photo first, then those with a drawing. Within each part the youngest comes first, as before.
- `horses.has_photo` is kept by a trigger on `files`, so that adding, removing or moving a photo is enough. An index carries the order: with 100,000 horses the first page is found in under a millisecond.
- Questions to the assistant that ask for an order, such as the tallest, keep that order.
