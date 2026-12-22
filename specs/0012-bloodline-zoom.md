# The bloodline on a phone

Task: #63

## Rules

- Three generations fit the width of a phone from 360 pixels. Four also fit, in smaller letters.
- Ancestors that are not recorded take no empty space.
- Two fingers change the size from "fits the screen" up to 250%, and the spot between the fingers stays in place. The buttons and ctrl + wheel do the same; the percentage goes back to the start.
- One finger still scrolls the page, and a tap still opens the horse.

## How it works

`components/usePinchZoom.ts` keeps the zoom. The tree is sized in `em` and percent, so the letters stay sharp and nothing is measured to lay it out.
