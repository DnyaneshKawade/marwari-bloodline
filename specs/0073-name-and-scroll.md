# The name with its type, and horses that come while scrolling

Task: #195.

## The page of a horse
- The big line is the type and the name: "Stallion Dev", "Late Mare Alamara". A name that says its type already, such as "Pathedi Stallion", stays as it is.
- Colour and age are no longer there. They stand in Details, the age beside the type.
- Elsewhere the colour is left out where it is not known. "Not known stallion" read like the name of another horse. Details still says "Not known".

## Search
- More horses come before the end is in sight. At the end it says so.
- Only the next part is read each time, so a long list does not get slower.
- The way back from a horse leads to the same place in the list.
- Each part counts as one list towards the daily limit (`0051`). Once that is reached, the list says so and stops.
- Without a connection the button "More horses" stays, to try again. Without scripts it is a plain link.
