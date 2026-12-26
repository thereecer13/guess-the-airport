# Guess the Airport

A photo quiz for phones. One photo, four airports, five rounds.

## Files

| File | What it is |
|---|---|
| `index.html`, `style.css`, `game.js` | The game |
| `airports.js` | **All airport data**: names, codes, photos and credits |
| `photos/` | The pictures |
| `review.html` | A page that lists every photo and credit for checking |
| `manifest.webmanifest`, `sw.js`, `icons/` | Lets the game be added to a phone's home screen and work offline |

## Add an airport or your own photos

1. Put the photo in the `photos` folder. A width of about 1200 pixels is plenty.
2. Open `airports.js` and copy one airport block. Change the code, name, city and photo lines.
   For your own pictures use `credit: "Family photo"`, `license: "Our own photo"`, `source: ""`.
3. List the photos in this order: a satellite or aerial view of the whole airport, then the inside of the international terminal, then the best-known landmark. An airport can have 1, 2 or 3 photos.
4. Make sure the airport's name or code cannot be read in the picture.
5. Open `review.html` to check it, then play a round.
6. Never reuse a photo's file name for a different picture. Phones keep saved copies by file name, so give a new picture a new name.
7. In `sw.js`, change `VERSION = 'v1'` to `'v2'` (and so on) so phones pick up the new files.

## How it plays

There is no score. One flight goes through every airport once, in random order. Progress is saved on the phone, so he can stop and continue later. A wrong guess is crossed out and he keeps guessing; the end screen shows how many he got right on the first try. A wrong guess is crossed out and he keeps guessing until he gets it. He can show a second and third photo at any time.

## Photo credits

Photo 1 of every airport is a satellite image from the European Sentinel-2 satellite (Copernicus Sentinel data, free to reuse with the credit "Contains modified Copernicus Sentinel data"). The other photos come from Wikimedia Commons under free licences (Creative Commons or public domain). Each photo's author, licence and source link is in `airports.js` and is shown in the game after each answer and on `review.html`. Photos were resized, and a few were cropped (noted on `review.html`).
