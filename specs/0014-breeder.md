# Owner and breeder

Task: #68

## Rules

- The form for a new horse has two separate parts: Owner, and Breeder (the person or stud farm where the horse was born).
- Breeder is the owner, someone else by name, or not known. The person adding the horse has to choose.
- The breeder is on the horse's profile under Details, and can be changed on the edit page. A change is noted in the history.
- A transfer changes the owner, never the breeder. When an owner who had not joined claims the horse, the breeder moves with them if it was the same person.

## Database

`014_breeder.sql` adds `horses.breeder_id`, empty for the horses that are already there.
