# The assistant knows horses for sale

Task: #170. Follows `0053` (horses for sale), `0029` (assistant) and `0044` (search with a sentence).

- "Bikau ghode", "mares for sale in Pune under 1.5 lakh", "2 lakh tak ke stallion", "sabse sasta bikau ghoda", "Raja bikau hai kya", "Raja ka daam".
- A sum is the price of the horse when sale is meant, or when it reaches one lakh and nobody speaks of a covering. Smaller sums stay the covering charge, as before. The answer always says how the sum was read.
- A horse without a price is left out when a price is asked, and the answer says so.
- Only members ask, as only members see prices.
- The filters have a new part in the address, `price=..200000`. It comes from a sentence, like the charge.

## Database

No change.
