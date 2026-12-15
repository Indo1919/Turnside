# Turnside · case study

What’s trending nearby, inside Apple Maps. An independent concept for Apple Maps by Matias Indacochea: New York
neighborhoods and places show this week’s change, every number shows its source (TikTok, Instagram and Google Trends),
and a working iPhone prototype runs the whole flow on 65 real places.

**Case study:** https://matiasindacochea.com/work/turnside/

One page that follows Turnside from a hackathon pitch to a layer inside Apple Maps:

- **Problem and method:** Apple Maps shows the famous places, while what’s new and trending lives in For You feeds.
  Eight Figma stages, informal conversations, two project reviews and a feedback session.
- **Turning point:** a self-critique on Nov 3 rebuilt it to Apple’s guidelines, with every number’s source. Then, on
  Nov 9, a review asked whether Turnside is a feature inside Apple Maps or its own app; it became a layer in Maps.
- **Decisions:** neighborhoods over single pins, a source on every number, one toggle in the Maps controls instead of a
  second app, and lists that lead with lesser-known places when Turnside is on.
- **How it works:** turn it on, see what’s trending, learn why, pick a place.
- **Accessibility:** Light, Dark and Reduce Transparency; a % and an arrow carry each change, so color is never the only
  signal; a quiet neighborhood says so instead of guessing.
- **Result and learned:** a working prototype on 65 real places in three neighborhoods, 362 final screens in Figma, and
  what comes next.

## Preview

Plain HTML, CSS and JavaScript with no build step and relative paths, so the page runs on GitHub Pages and inside the
portfolio at `work/turnside/`.

```bash
python3 -m http.server 4420
# then open http://localhost:4420
```

## What's here

- `index.html`: the page, with its styles and scripts inline.
- `cs/`: the case study’s images (each phone screen at 1206x2622 plus a 460x1000 copy, the decision crops, one frame per
  design stage, the iPhone Duo frame from Nov 2) and the iPhone 18 frame from Apple Design Resources.
- `assets/`: the icon, the Apple touch icon and the share image.
- `app/`: the working prototype. `app/index.html` opens it full screen; `app/?embed` is the copy the case study loads into
  its iPhone after a tap. `app/data/places.json` holds the 65 places.

Independent concept, not affiliated with Apple, TikTok, Instagram or Google. Prototype screens use Apple Maps
screenshots. Map data: NYC Open Data and © OpenStreetMap contributors.

Apple, iPhone and Apple Maps are trademarks of Apple Inc. TikTok, Instagram and Google are trademarks of their owners.
