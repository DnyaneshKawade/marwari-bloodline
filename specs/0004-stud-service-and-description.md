# Stud service and a description

Task: #40

## Problem

An owner could offer a stallion only after adding it, on a page that was easy to miss, and there was no place to describe a horse.

## Rules

- A stallion or colt can be marked "Available for stud service", while adding it or later. A colt can be offered from about two years (700 days); a gelding, mare or filly cannot.
- The covering charge (stud fee) and the terms are optional. With no charge the profile says "Ask the owner".
- Only the owner or admin decides this, so it is not asked when listing somebody else's horse. It ends when the horse is transferred.
- Any horse can have a description of up to 2,000 characters. The person who may edit the horse writes it.

## Done when

- [x] A colt can be offered with no charge while it is added, and a mare is not asked (`site.e2e`: "a colt can be offered ...", "stud service is not asked for a mare").
- [x] 2,000 characters over several lines are kept and shown (`site.e2e`).
- [x] Stud service is a filter of the search (`site.e2e`: "filters combine ...").

## Left out

Booking a covering on the site, and searching by charge.
