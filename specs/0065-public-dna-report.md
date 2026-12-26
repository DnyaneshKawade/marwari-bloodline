# Everyone can open the DNA report

Task: #174. Changes what `0049` and `0056` said about DNA reports.

- The newest report of a horse opens from its page: "Open report" beside the DNA mark in Details, and "Open report" where the marks are explained. The same on a shared link or QR code. A visitor's short page stays short.
- It shows as soon as it is sent, with "not checked yet" beside it, and also when it did not match. A report that admin could not accept is not shown.
- The address of a report cannot be guessed. A horse that is not public yet keeps its report closed.
- Before attaching, the member reads that everyone can open the report and that numbers and addresses on it should be covered.
- Reports from before this change were attached under a promise that only the owner and admin see them. They stay closed until the owner or admin presses "Show it to everyone" on the Edit page.

## Database

`046_open_reports.sql`: `files.open`, false for all files that exist.
