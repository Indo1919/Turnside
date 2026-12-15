# Turnside · case study

What’s trending nearby, inside Apple Maps. An independent concept for Apple Maps by Matias Indacochea: New York
neighborhoods and places show this week’s change, every number shows its source (TikTok, Instagram and Google Trends),
and a working iPhone prototype runs the whole flow on 65 real places.

**Case study:** https://matiasindacochea.com/work/turnside/

One page in two parts, built on the structure of Turnside's presentation (`Indo1919/turnside-maps`):

- **The film:** the page opens on a 4-minute cut of the presentation's product tour (no sound). `#film` plays it.
  The page closes on the film's last line: "Every city has another side."
- **The product:** the problem (a good feed takes months to build; new places show up there first, not on the map), one
  button in the Maps controls, reading the map (blue means trending; deeper blue, faster growth), why a place is
  trending (one number from TikTok, Instagram and Google Trends, with its sources), and places with directions and a
  shareable link.
- **How it came together:** method (informal conversations, two project reviews and a feedback session, eight Figma
  stages), four rounds of self-critique (Nov 2–3), each lesson shown in Turnside's own screens, before and after, the turning point (a review asked whether it is a
  feature inside Apple Maps or its own app; it became a layer in Maps), the number (six ways to show activity, five
  versions to make it honest), and built into Maps (the same place card, now with why; every appearance).
- **The result:** a working prototype on 65 real places in three neighborhoods, 362 final screens in Figma, what was
  learned and what comes next.

## Preview

Plain HTML, CSS and JavaScript with no build step and relative paths, so the page runs on GitHub Pages and inside the
portfolio at `work/turnside/`.

```bash
python3 -m http.server 4420
# then open http://localhost:4420
```

## What's here

- `index.html`: the page, with its styles and scripts inline.
- `film/`: the film (`turnside-film.mp4`, 1920x1080, 30 fps, H.264, silent) and its poster in two sizes.
- `cs/`: the case study’s images (each phone screen at 1206x2622 plus a 460x1000 copy, crops of the presentation's
  process slides with a smaller copy, a still from the film, one frame per design stage, the iPhone Duo frame from
  Nov 2) and the iPhone 18 frame from Apple Design Resources.
- `assets/`: the icon, the Apple touch icon and the share image.
- `app/`: the working prototype. `app/index.html` opens it full screen; `app/?embed` is the copy the case study loads into
  its iPhone after a tap. `app/data/places.json` holds the 65 places.

Independent concept, not affiliated with Apple, TikTok, Instagram or Google. Prototype screens use Apple Maps
screenshots. Map data: NYC Open Data and © OpenStreetMap contributors.

Apple, iPhone and Apple Maps are trademarks of Apple Inc. TikTok, Instagram and Google are trademarks of their owners.
