# Fast and still

Task: #162

## Limits every page keeps

Measured on a phone 390 px wide, processor 4 times slower, 1.6 Mbit/s, 150 ms, nothing stored:

| What | Limit | Where it comes from |
| --- | --- | --- |
| Main content seen | 2.5 s | web.dev, Core Web Vitals |
| Movement while opening | 0.1 | web.dev, Core Web Vitals |
| Answer to a tap | 0.1 s something changes, 1 s the new page | Nielsen Norman Group |
| Letters loaded | 120 KB in English | our own |

## Letters

- Each page loads the letters of its own language only. A name in another script is shown in the letters of the phone. The list of languages in Settings too.
- The files have no width axis. Nothing used it but one number.
- Until our letters have come, Roboto stands in, set to their width for each weight. Next.js does the same with Arial, which Android phones do not have.

## Result

| | Before | After |
| --- | --- | --- |
| Settings, main content | 8.6 s | 1.8 s |
| Letters on Settings | 2,421 KB | 54 KB |
| Letters on All horses with one Hindi name | 821 KB | 54 KB |
| Letters for a page in Hindi | 820 KB | 305 KB |
| Movement, farm page | 0.163 | 0.001 |
| Movement, horse page | 0.101 | 0.000 |

## Database

No change.
