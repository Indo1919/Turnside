// All twin CSS lives in the twin's shadow root. No global rules.
export const CSS = `
:host { all: initial; display: block; }
.tw {
  position: relative; width: 402px; height: 874px; overflow: hidden;
  font-family: -apple-system, "SF Pro Text", "SF Pro", "SF Pro Display", system-ui, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased; color: #17191c; user-select: none; -webkit-user-select: none;
  transform-origin: 0 0; contain: layout paint; touch-action: none;
  --ink: #17191c; --blue: #0068cc; --btn: #0077e8; --btn2: #eaf3fc; --green: #137244; --red: #ab3934;
  --label2: #575f69; --label3: rgba(60,60,67,.34); --sep: rgba(60,60,67,.16);
  --tile: #f0f6fa;
}
.tw.nocursor, .tw.nocursor * { cursor: none !important; }
.tw * { box-sizing: border-box; }
.abs { position: absolute; }
.map { position: absolute; inset: 0; }
.map canvas { width: 100%; height: 100%; display: block; }
.ic { display: inline-block; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center; mask-position: center;
  -webkit-mask-size: contain; mask-size: contain; background: currentColor; flex: none; }
.logo { display: inline-block; flex: none; background-size: contain; background-repeat: no-repeat; }

/* Liquid Glass: src/glass.js (GLASS_CSS + inline fill and backdrop-filter per element) */
.tap { cursor: pointer; }
.press { transition: none; }

/* status bar */
.status { left: 0; top: 0; width: 402px; height: 54px; pointer-events: none; z-index: 3; /* above the intro sheet */ }
.status .contrast { position: absolute; inset: 0 0 -14px 0; background: linear-gradient(rgba(255,255,255,.55), rgba(255,255,255,0)); }
.status .time { position: absolute; left: 0; width: 134px; top: 16px; text-align: center; font-size: 17px; font-weight: 600; letter-spacing: -.2px; }
.status .r { position: absolute; right: 30px; top: 19px; display: flex; gap: 6px; align-items: center; }

/* weather + tag */
.weather { left: 20px; top: 63px; width: 68px; height: 49px; border-radius: 14px; }
.weather .t { position: absolute; left: 9px; top: 6px; font-size: 21px; font-weight: 600; display: flex; align-items: center; gap: 2px; letter-spacing: -.3px; }
.weather .a { position: absolute; left: 10px; top: 31px; font-size: 11px; font-weight: 600; color: rgba(0,0,0,.8); display: flex; align-items: center; gap: 4px; }
.weather .a b { width: 6px; height: 6px; border-radius: 3px; background: #2FBF4F; display: inline-block; }
.nyc { left: 18px; top: 124px; width: 131px; height: 39px; border-radius: 19.5px; padding: 0 0 0 9px; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; white-space: nowrap; }
.legend { left: 18px; top: 175px; width: 167px; height: 32px; border-radius: 16px; font-size: 13px; white-space: nowrap; }
.legend > span { position: absolute; top: 0; line-height: 32px; }
.legend .nm { left: 9px; font-weight: 600; z-index: 1; }
.legend .bar { left: 58px; top: 12px; width: 56px; height: 8px; border-radius: 4px; background: linear-gradient(90deg, #c2e5ff, #0179f0); }
.legend .hi { left: 120px; font-weight: 400; color: var(--label2); }

/* map controls */
.controls { left: 336px; top: 63px; width: 46px; height: 178px; border-radius: 23px; }
.controls .b { position: absolute; left: 0; width: 46px; display: flex; align-items: center; justify-content: center; color: var(--ink); }
.controls .hlbg { position: absolute; left: 5px; top: 4px; width: 36px; height: 36px; border-radius: 18px; background: #D3EBFF; }
.controls .csym { position: absolute; }
.controls .csym svg { display: block; }
.controls .b .ic { position: relative; }
.controls .b3d { font-size: 15px; font-weight: 700; letter-spacing: -.2px; }
.lookaround { left: 20px; width: 46px; height: 46px; border-radius: 23px; display: flex; align-items: center; justify-content: center; color: var(--ink); }

/* chips */
.chips { left: 0; width: 402px; height: 48px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
.chips::-webkit-scrollbar { display: none; }
.chips .crow { position: absolute; left: 20px; top: 6px; display: flex; gap: 8px; padding-right: 20px; }
.chip { position: relative; background: rgba(239,240,243,.54); height: 36px; border-radius: 18px; display: flex; align-items: center; gap: 7px; padding: 0 14px 0 6px; font-size: 16px; font-weight: 600; white-space: nowrap; color: #000; }
.chip.all { padding: 0 15px; }
.chip .dot { width: 24px; height: 24px; border-radius: 12px; flex: none; display: flex; align-items: center; justify-content: center; color: #fff; }
/* Figma: 15 pt labels, ink 1 pt above the box centre (the chip widths are fixed: twin.js CHIP_W) */
.chip:not(.all) > span:last-child { font-size: 15px; position: relative; top: -1px; }
.chip.on { color: #fff; box-shadow: 0 4px 14px rgba(0,0,0,.14); }
.chip.on .dot { background: rgba(255,255,255,.28) !important; }


/* search tray (home) */
.tray { left: 22px; top: 785px; width: 358px; height: 63px; border-radius: 31.5px; }
.tray .field { position: absolute; left: 10px; top: 10px; width: 288px; height: 43px; border-radius: 21.5px; background: rgba(118,118,128,.1); display: flex; align-items: center; gap: 8px; padding-left: 12px; font-size: 17px; color: rgba(0,0,0,.7); }
.tray .mic { position: absolute; left: 255px; top: 21px; color: rgba(0,0,0,.65); }
.tray .me { position: absolute; left: 304px; top: 12px; width: 40px; height: 40px; border-radius: 20px; background: #E3E3E8; display: flex; align-items: center; justify-content: center; color: #8E8E93; }

/* sheets */
.sheet { left: 5px; width: 392px; border-radius: 32px; overflow: hidden; }
.sheetglass { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }
.handle { position: absolute; left: 174px; top: 9px; width: 44px; height: 5px; border-radius: 3px; background: #B0B4BA; }
.content { position: absolute; left: -5px; top: 0; width: 402px; }
.homeind { left: 144px; top: 858px; width: 114px; height: 5px; border-radius: 2.5px; background: #000; pointer-events: none; z-index: 3; }

/* text */
.t { position: absolute; white-space: nowrap; }
.h1 { font-size: 22px; font-weight: 700; letter-spacing: .1px; }
.h2 { font-size: 20px; font-weight: 600; }
.b17 { font-size: 17px; font-weight: 500; }
.s13 { font-size: 13px; color: var(--label2); }
.up { color: var(--green); font-weight: 600; }
.down { color: var(--red); font-weight: 600; }
.sep { position: absolute; height: 1px; background: var(--sep); transform: scaleY(.5); transform-origin: 0 0; }
.circbtn { position: absolute; width: 40px; height: 40px; border-radius: 20px; display: flex; align-items: center; justify-content: center; color: var(--ink); }
.row { position: absolute; left: 0; width: 402px; }
.hit { position: absolute; }
.chev { color: #666d75; }

/* search */
.sfield { position: absolute; left: 21px; top: 24px; width: 285px; height: 47px; border-radius: 23.5px; display: flex; align-items: center; gap: 8px; padding-left: 14px; font-size: 18px; letter-spacing: .45px; }
.sfield .ph { color: var(--label2); }
.sfield .caret { width: 2px; height: 22px; background: var(--blue); border-radius: 1px; margin-left: -6px; }
.cancel { position: absolute; left: 318px; top: 35px; font-size: 17px; color: var(--blue); }
.catbtn { position: absolute; width: 64px; text-align: center; font-size: 13px; color: var(--ink); }
.catbtn .c { width: 52px; height: 52px; border-radius: 26px; margin: 0 auto 7px; display: flex; align-items: center; justify-content: center; color: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.1); }
.rowicon { position: absolute; width: 32px; height: 32px; border-radius: 16px; display: flex; align-items: center; justify-content: center; color: #fff; }

/* place card */
.title25 { font-size: 25px; font-weight: 700; letter-spacing: -.7px; text-align: center; }
.sub14 { font-size: 14px; color: var(--label2); text-align: center; }
.btn { position: absolute; height: 48px; border-radius: 24px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 16px; font-weight: 600; }
.btn.primary { background: var(--btn); color: #fff; }
.btn.secondary { background: var(--btn2); color: var(--blue); }
.cover { position: absolute; border-radius: 18px; overflow: hidden; color: #fff; }
.cover .addr { position: absolute; left: 14px; bottom: 14px; width: 152px; font-size: 15px; font-weight: 600; line-height: 18px; white-space: normal; }
.cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ttile { position: absolute; border-radius: 18px; background: var(--tile); }
.ttile .lbl { position: absolute; left: 33px; top: 12px; font-size: 13px; font-weight: 600; color: var(--label2); }
.ttile .big { position: absolute; left: 12px; top: 33px; font-size: 28px; font-weight: 700; color: var(--green); letter-spacing: -.4px; }
.ttile .wk { position: absolute; left: 12px; top: 68px; font-size: 13px; color: var(--label2); }
.ttile .logos { position: absolute; left: 12px; top: 90px; display: flex; gap: 4px; }
.details { position: absolute; left: 22px; width: 358px; border-radius: 17px; background: var(--tile); }
.toolbar { left: 128px; top: 804px; width: 146px; height: 47px; border-radius: 23.5px; display: flex; align-items: center; justify-content: space-around; padding: 0 8px; color: var(--ink); }
.stars { color: rgba(60,60,67,.55); letter-spacing: 1px; font-size: 12px; }

/* pins */
.pins { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
.pin { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: pointer; }
.pin .mk { position: absolute; pointer-events: none; }
/* taps: the strips (.hb), and the marker as drawn (.hbm: Figma's outline, its 1.82 stroke included and clipped to the
   frame, mitred at the tip; the selected marker is the same shape x 1/0.7) */
.pin .hb { position: absolute; }
.pin .hbm { clip-path: polygon(47.89% 1.49%, 42.86% 1.79%, 36.47% 2.68%, 31.28% 3.87%, 27.44% 5.06%, 22.93% 6.85%, 17.74% 9.52%, 14.14% 11.90%, 10.45% 14.88%, 7.22% 18.15%, 4.06% 22.32%, 1.58% 26.79%, 0.30% 30.06%, 0.00% 31.25%, 0.00% 47.92%, 1.58% 52.38%, 3.46% 55.95%, 6.32% 60.12%, 9.17% 63.39%, 11.95% 66.07%, 15.64% 69.05%, 19.55% 71.73%, 31.20% 78.87%, 37.14% 83.63%, 40.23% 86.90%, 42.56% 89.88%, 45.11% 93.75%, 48.57% 100.00%, 51.13% 100.00%, 56.92% 91.37%, 60.60% 86.90%, 64.66% 82.74%, 66.99% 80.65%, 72.03% 76.79%, 80.45% 71.73%, 84.36% 69.05%, 88.05% 66.07%, 90.83% 63.39%, 93.68% 60.12%, 96.54% 55.95%, 98.42% 52.38%, 100.00% 47.92%, 100.00% 31.25%, 99.70% 30.06%, 98.42% 26.79%, 95.94% 22.32%, 92.78% 18.15%, 89.55% 14.88%, 86.69% 12.50%, 82.26% 9.52%, 77.07% 6.85%, 72.56% 5.06%, 68.72% 3.87%, 63.53% 2.68%, 57.14% 1.79%, 52.11% 1.49%); }
/* Figma: a solid #F0F6FA halo, 2.5 pt outside each line, round joins, clipped to the label's box */
.pin .lab { position: absolute; text-align: center; font-size: 12px; line-height: 14px; white-space: nowrap; overflow: hidden;
  text-shadow: 2.50px 0.00px 0 #F0F6FA, 2.31px 0.96px 0 #F0F6FA, 1.77px 1.77px 0 #F0F6FA, 0.96px 2.31px 0 #F0F6FA, 0.00px 2.50px 0 #F0F6FA, -0.96px 2.31px 0 #F0F6FA, -1.77px 1.77px 0 #F0F6FA, -2.31px 0.96px 0 #F0F6FA, -2.50px 0.00px 0 #F0F6FA, -2.31px -0.96px 0 #F0F6FA, -1.77px -1.77px 0 #F0F6FA, -0.96px -2.31px 0 #F0F6FA, -0.00px -2.50px 0 #F0F6FA, 0.96px -2.31px 0 #F0F6FA, 1.77px -1.77px 0 #F0F6FA, 2.31px -0.96px 0 #F0F6FA, 1.30px 0.00px 0 #F0F6FA, 0.92px 0.92px 0 #F0F6FA, 0.00px 1.30px 0 #F0F6FA, -0.92px 0.92px 0 #F0F6FA, -1.30px 0.00px 0 #F0F6FA, -0.92px -0.92px 0 #F0F6FA, -0.00px -1.30px 0 #F0F6FA, 0.92px -0.92px 0 #F0F6FA; }
.pin .lab .n { font-weight: 600; color: var(--ink); }
.pins.nohit .pin, .pins.nohit .pin * { pointer-events: none !important; }
/* v1.5: the growth line is SF Pro Heavy 14 on a 17 pt line (two-line labels 31 tall, the value alone 17) */
.pin .lab .g { font-size: 14px; line-height: 17px; font-weight: 800; color: var(--green); }
.pin .lab .g.down { color: var(--red); }
/* Apple's own name for a place whose Figma label is the value only (All maps): Semibold 12 ink, the same halo,
   centred in the box Figma's map image prints it in; under the pins, no taps */
.apname { position: absolute; left: 0; top: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  pointer-events: none; font-size: 12px; line-height: 14px; font-weight: 600; color: var(--ink); white-space: nowrap; text-align: center;
  text-shadow: 2.50px 0.00px 0 #F0F6FA, 2.31px 0.96px 0 #F0F6FA, 1.77px 1.77px 0 #F0F6FA, 0.96px 2.31px 0 #F0F6FA, 0.00px 2.50px 0 #F0F6FA, -0.96px 2.31px 0 #F0F6FA, -1.77px 1.77px 0 #F0F6FA, -2.31px 0.96px 0 #F0F6FA, -2.50px 0.00px 0 #F0F6FA, -2.31px -0.96px 0 #F0F6FA, -1.77px -1.77px 0 #F0F6FA, -0.96px -2.31px 0 #F0F6FA, -0.00px -2.50px 0 #F0F6FA, 0.96px -2.31px 0 #F0F6FA, 1.77px -1.77px 0 #F0F6FA, 2.31px -0.96px 0 #F0F6FA, 1.30px 0.00px 0 #F0F6FA, 0.92px 0.92px 0 #F0F6FA, 0.00px 1.30px 0 #F0F6FA, -0.92px 0.92px 0 #F0F6FA, -1.30px 0.00px 0 #F0F6FA, -0.92px -0.92px 0 #F0F6FA, -0.00px -1.30px 0 #F0F6FA, 0.92px -0.92px 0 #F0F6FA; }
/* Figma "Maps / Neighborhood label" (Small): name 12 Semibold, 8% tracking, 12 pt lines, #686F73; change Bold 11 on a
   13 pt line, 1 pt below; halo #F7F4EF at 90%, 2.5 pt outside, not clipped */
.nblab { position: absolute; text-align: center; pointer-events: none; cursor: pointer; white-space: nowrap; /* Figma: #F7F4EF at 90%, 2.5 outside, miter join */ -webkit-text-stroke: 5px rgba(247,244,239,.9); paint-order: stroke fill; }
.nblab .n { white-space: pre-line; line-height: 12px; font-size: 12px; font-weight: 600; letter-spacing: .96px; color: #686F73; text-transform: uppercase; }
/* v1.5: the change is Heavy 15 on an 18 pt line on both labels; it grows downward (twin.js nbTransform) */
.nblab .v { font-size: 15px; line-height: 18px; font-weight: 800; margin-top: 1px; }
/* Large (a neighborhood's own map): name 15 on 15 pt lines, gap 2, change Bold 13 on a 16 pt line, halo 3 */
.nblab.lg { -webkit-text-stroke-width: 6px; }
.nblab.lg .n { font-size: 15px; line-height: 15px; letter-spacing: 1.2px; }
.nblab.lg .v { font-size: 15px; line-height: 18px; margin-top: 2px; }
.dotme { position: absolute; width: 22px; height: 22px; border-radius: 11px; background: #0A84FF; border: 3.5px solid #fff; box-shadow: 0 1px 5px rgba(0,0,0,.3); margin: -11px 0 0 -11px; pointer-events: none; }

.pins.touches { z-index: 5; }
/* the intro sheet (712:20739): above the chrome, under the status bar and home indicator */
.intro { left: 0; top: 0; width: 402px; height: 874px; z-index: 2; }
.intro .dim { position: absolute; inset: 0; }
.intro .isheet { position: absolute; left: 0; top: 62px; width: 402px; height: 812px; background: #fff; border-radius: 38px 38px 0 0; overflow: hidden; }
.intro .mark { width: 96px; height: 96px; border-radius: 48px; background: #d3ebff; }
.intro .title { width: 354px; text-align: center; font-size: 34px; line-height: 41px; font-weight: 700; letter-spacing: .4px; color: #000; white-space: nowrap; }
.intro .title .ts { color: #007aff; }
.intro .ic38 { width: 38px; height: 38px; }
.intro .ic38 svg { display: block; }
.intro .h { width: 258px; font-size: 17px; line-height: 22px; font-weight: 600; color: #000; }
.intro .d { width: 258px; font-size: 15px; line-height: 20px; color: rgba(60,60,67,.6); }

/* touches */
.touch { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 22px; pointer-events: none;
  background: rgba(255,255,255,.38); box-shadow: 0 0 0 1.5px rgba(0,0,0,.22), 0 2px 10px rgba(0,0,0,.18); z-index: 999; }

/* list */
.scroll { position: absolute; left: -5px; width: 402px; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.scroll::-webkit-scrollbar { display: none; }
.hero { position: absolute; left: 15px; top: 5px; width: 372px; height: 146px; border-radius: 24px; overflow: hidden; }
.hero img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hero .shade { position: absolute; inset: 0; background: linear-gradient(rgba(0,0,0,0) 30%, rgba(0,0,0,.62)); }
.seg { position: absolute; left: 23px; width: 356px; height: 40px; border-radius: 20px; background: #F3F5F7; }
.seg .on { position: absolute; left: 3px; top: 3px; width: 174px; height: 34px; border-radius: 17px; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.08); }
.seg .o { position: absolute; top: 11px; width: 175px; text-align: center; font-size: 14px; font-weight: 500; }
.thumb { position: absolute; width: 51px; height: 48px; border-radius: 10px; overflow: hidden; display: flex; align-items: center; justify-content: center; color: #fff; }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.wide { position: absolute; left: 24px; width: 354px; height: 48px; border-radius: 24px; background: var(--btn2); color: var(--blue); display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 16px; font-weight: 600; }
`;
