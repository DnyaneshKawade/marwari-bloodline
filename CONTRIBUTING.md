# How we work

Small steps, each with a number, and the site always works.

1. **Task.** Every change starts as a [GitHub issue](https://github.com/DnyaneshKawade/marwari-bloodline/issues). Its number, such as `#12`, goes on the branch, the commits and the pull request.
2. **Spec.** A new feature gets one page in `specs/`, written before the code: the problem, the rules, and "done when", a list that can be checked. A small fix needs only the issue.
3. **Branch.** `task/12-short-name`, made from `main`.
4. **Tests.** Each line under "done when" is covered by a check in `test/`, or the spec says who checks it by hand.
5. **Pull request.** The title ends with the number: `Add farm photos (#12)`. "Closes #12" in the text closes the task when it goes live.
6. **Checks.** GitHub runs lint, rules, a full build on an empty database, types and the main journeys in a browser. Nothing is merged while a check fails.
7. **Live.** Merging into `main` updates the site. If something is wrong, revert the pull request; do not repair the live site by hand.

## Sprints

A sprint is one week and is a [milestone](https://github.com/DnyaneshKawade/marwari-bloodline/milestones). It holds only what can be finished in that week. A new idea becomes an issue without a milestone and waits for the next sprint, unless it is urgent.

## Database changes

A migration that has run is never edited; add the next number. The old version of the site must still work with the new tables for the minute in which the site changes over, so add first, and remove in a later task.
