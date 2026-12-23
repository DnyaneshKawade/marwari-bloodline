# The assistant: farms, members and the other details

Task: #107. Sentences and links: #114

## Decided by DK

- The assistant answers about members and the other details too, with as many details as possible (2026-12-23).

## Who may ask what

- Everybody: what the pages show anyway. Farms and owners, their horses, farms of a place, show records, earlier owners, mares in foal, everything about a horse, two horses side by side, totals, and how to do something. A phone number only when its owner shows it.
- A member: also their own horses, approvals and account.
- Admin: also phone, email, status, last login, approvals, reports and notes of a member, whose number it is, lists of new, blocked and inactive members, what is waiting, what happened, storage, backup and likely duplicates.
- The microchip and the covering register follow the rule of the horse's page: owner and admin.
- Passwords are never answered. While admin looks at the site as a member, the answers are those of the member.

## How it works

1. `wordsOf` in `domain/ask.ts` joins several words that ask for one detail into one, such as "previous owner". So relations work with every detail: "Sultan ke baap ke owner ka number".
2. `domain/ask-more.ts` reads the questions that are not about one horse. It knows no facts and no rights.
3. `server/queries/ask-more.ts` answers them. Every private answer is behind `isAdmin` or `inside`. `server/queries/ask-horse.ts` tells the details of a horse.
4. Farms and people are found by ear, as horses are. "Stud", "farm" and "stables" in a name do not count.

## Rules

- A name that a horse has means the horse, until "farm" or "member" stands beside it.
- An answer is told in sentences, as a person would (#114). Names of horses, farms and members in it open their page; a name is a link once in each answer. The link is made from an id by `horseLink` and `farmLink`, never from typed text, and `answer` removes links to pages that are closed. Only two horses side by side are a table.
- Several people with one name, or a name nobody has, give a list to choose from. Two names in one question are answered one at a time.
- "Uska number?" means the farm, member or horse of the last answer.

## Checked with

- 103 questions about these matters in `test/more-questions.ts`. Of the first 92, written before the first run, 82 were understood at once. About 90 more were asked on a running site, and most misses were then fixed.
- Under 0.3 second on 100,000 horses and 15,000 members, except likely duplicates, which only admin can ask (2 seconds).

## Not in this task

"Without" and "not" as conditions, two farms in one answer, and questions in Indian scripts.

## Database

`024_ask_people.sql` adds `farm_key` and indexes. No data changes.
