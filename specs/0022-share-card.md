# A picture of a horse to share

Task: #74. Waiting: #117

## Rules

- Share on the profile of a horse opens a window with a tall picture (1080 × 1920) for a WhatsApp status or an Instagram story. From there: share the picture, save it, or share only the link.
- The picture has the cover photo, name, type, colour, year of birth, height, sire, dam, public ID and a QR code to the profile. Its words are in the language of the visitor.
- Each parent has its mark: owner verified or not verified. A rejected parent is left out. There is never a phone number.
- A photo is not cropped so far that the horse loses its head or legs. It then stands on a blurred copy of itself. Without a photo the painting is used.
- A link sent in a chat shows a wide picture (1200 × 630) in English, without the QR code, because the link itself can be pressed.
- A horse that is not public has no picture.
- An answer that takes more than 12 seconds is asked for once more, then the window offers Try again. It never waits for ever.

## How it works

`/card/{id}?as=story|wide&l=language&v=...` makes a JPEG with sharp and the fonts in `server/fonts` (SIL Open Font License). `v` changes with everything the picture shows. Any other address is sent on to the right one, so made-up addresses make no work. The host keeps each picture for a week; nothing goes into the database.
