# Pedigree certificate

Task: #20

## Rules

- Every public horse has a certificate at `/horse/{id}/certificate`, linked from its profile. Anyone can open and print it.
- One A4 page: photo or painting, name, public ID, type, colour, birth date, height, markings, breeder, owner, whether each parent's owner and the DNA report have been verified, and up to four generations. Only as many generations as are recorded are drawn, at least two.
- Each ancestor says Verified or Not verified. Behind a parent that was rejected or is not public yet, nothing is shown.
- The QR code opens the live profile, so an old print cannot hide a change. The day of printing is on the page.
- No phone number, and search engines do not list it.

## How it works

It is a normal page, printed by the browser: "Save as PDF" on Android makes the file, so the server makes none. All sizes are shares of the page width (`cqw`), so the phone shows what the printer prints. It is always light, also in dark mode.
