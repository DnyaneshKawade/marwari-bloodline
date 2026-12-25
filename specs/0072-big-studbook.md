# Fast with 100,000 horses

Task: #193.

Time to answer a request, median of three, on one computer with made-up studbooks. A member who follows 30 farms:

| Page | 1,000 horses | 10,000 | 100,000 | 100,000 before |
|---|---|---|---|---|
| Home | 50 ms | 91 ms | 114 ms | 2,510 ms |
| Discover | 27 ms | 77 ms | 95 ms | 2,510 ms |
| Search for a name | 23 ms | 26 ms | 82 ms | 104 ms |
| List with filters | 23 ms | 23 ms | 39 ms | 56 ms |
| New horse, ten generations | 88 ms | 117 ms | 132 ms | 168 ms |
| List of farms | 17 ms | 58 ms | 95 ms | 134 ms |

- **Discover and Picked for you** used to sort every horse on each visit. Now they take the close relatives, and on Discover also 3,000 others from a place in the studbook that changes every day. An index holds that order.
- With fewer than 3,000 horses all of them still take part, in the same order as before. With more, a horse outside the day's 3,000 waits for another day.
- **Horses opened before** are looked up by number, and who opened a horse by an index.
- Search uses the index on the letters of a name, and the bloodline goes from parent to parent. Neither reads the whole studbook. Counting what a search or a filter found does grow with the number found.
