# "Uploaded by admin", and only the state is required

Task: #172. Follows `0007` (profiles) and `0056` (what visitors see).

## The tag

- A horse that admin put in the studbook shows "Uploaded by admin" on a line of its own: on the full page, on a shared link and on a visitor's short page.
- It says who made the entry, not that anything was checked, so it has no tick and no colour of a verified mark.
- It stays when the horse gets another owner. The Owner tab says "Listed by: Admin" in place of the name, and so does the assistant.
- It follows from `listed_by` and the role of that account, so earlier entries have it at once.

## Location

- Joining, farm details, the place of a horse and the place of an owner who has not joined: only the state has to be chosen. District, taluka and address are marked optional.
- The place of a horse may stay empty as a whole, which means at its owner's place.
- With a district and no taluka the map link shows the district's main town. With a state only there is no map link.
- A state without a district is found by the filter for the state, and gives no empty choice in the lists of districts.

## Database

No change.
