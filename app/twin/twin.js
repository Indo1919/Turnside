// Turnside live twin: the prototype rebuilt in code from the locked Figma screens.
// Contract: iCloud Drive/Turnside/TEAM.md ("Twin <-> site"). Owner: the Mac Figma session.
//
//   import { createTwin } from './twin/twin.js';
//   const twin = createTwin();
//   await twin.mount(el, { mapMode: 'transparent', touchCircles: true });
//   window.addEventListener('twin:screen', (e) => e.detail /* {screen, slug, pose, highlights, state} */);
//   twin.reset(); twin.goto('473:8554'); twin.setClock('manual'); twin.step(1 / 30);
import { CSS } from './src/styles.js';
import { Clock, Spring, clamp, lerp, smooth } from './src/anim.js';
import * as geo from './src/geo.js';
import { GlassFX, detectTier, GLASS_CSS, backdropRoots } from './src/glass.js';

const BASE = new URL('.', import.meta.url);
const asset = (p) => new URL(p, BASE).href;
const LOGO = { TikTok: asset('assets/logos/tiktok.svg'), Instagram: asset('assets/logos/instagram.svg'), Google: asset('assets/logos/google.svg') };
const SRC_NAME = { TikTok: 'TikTok', Instagram: 'Instagram', Google: 'Google' };

// ---------- screen ids (Figma node ids) ----------
const HOME_IDS = {
  'tribeca/on/3d': '327:22', 'tribeca/on/2d': '327:21', 'tribeca/off/3d': '327:20',
  'les/on/3d': '327:30', 'les/on/2d': '327:29', 'les/off/3d': '327:28', 'les/off/2d': '327:27',
  'midtown/on/3d': '327:40', 'midtown/on/2d': '327:39', 'midtown/off/3d': '327:38', 'midtown/off/2d': '327:37',
};
const OVERVIEW = { food: '469:7888', nightlife: '469:7988', coffee: '469:8092', shopping: '469:8194', culture: '469:8294' };
const SEARCH = '475:8595', RESULTS = '475:8716';
const RESET_SCREEN = '327:22';
// v1.5: the neighborhood cards (Figma 327:23 / 327:32 / 327:42, opened from an All map's link) and the intro sheet
const CONTEXT = { tribeca: '327:23', les: '327:32', midtown: '327:42' };
const INTRO = '712:20739', INTRO_NEXT = '327:20'; // Continue: Tribeca with Turnside off, 3D (Figma's 327:4 start screen)
// the neighborhood cards' own content, as Figma prints it (photo: assets/photos; tile: the area tile's width, to x 380)
const NB_CARD = {
  tribeca: { photo: 'e2bd2db43738e6cde1c53485561aa507422e26c2', pw: 213, tw: 137, logos: ['TikTok', 'Instagram', 'Google'],
    about: 'In the 1800s, textile merchants filled the lofts south of Canal Street. Their loading bays and cast-iron façades still line these blocks.',
    source: 'NYC Landmarks Preservation Commission  ↗' },
  les: { photo: '53ea4707656108cbf7ed3f0d537451f72502f235', pw: 149, tw: 201, logos: ['Instagram', 'TikTok', 'Google'],
    about: 'Generations of immigrant families made their homes in tenements here. Small shops and food markets grew along the same streets.',
    source: 'Tenement Museum  ↗' },
  midtown: { photo: '1dc5f002a3e2f0d315876ce0c11eb416c2947126', pw: 229, tw: 121, logos: ['Instagram', 'TikTok', 'Google'],
    about: 'Rockefeller Center reshaped these blocks in the 1930s. Radio City Music Hall opened in 1932, as work began on 30 Rockefeller Plaza.',
    source: 'Rockefeller Center  ↗' },
};
// the intro sheet's three rows (Figma 712:20739; icons exported from it as SVG, 38 x 38)
const INTRO_ROWS = [
  { y: 406, icon: 419, h: 'See what’s trending', d: 'Neighborhoods light up to show where the city is buzzing.',
    svg: '<svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M19 35.625C28.1817 35.625 35.625 28.1817 35.625 19C35.625 9.81827 28.1817 2.375 19 2.375C9.81827 2.375 2.375 9.81827 2.375 19C2.375 28.1817 9.81827 35.625 19 35.625Z" fill="#007AFF"/><path d="M10.7667 24.7L16.4667 19L20.425 22.325L26.6 15.675" stroke-width="3.00833" stroke-linecap="round" stroke-linejoin="round" stroke="white"/><path d="M21.85 15.675H26.6V20.425" stroke-width="3.00833" stroke-linecap="round" stroke-linejoin="round" stroke="white"/></svg>' },
  { y: 500, icon: 513, h: 'Places with momentum', d: 'Every pin shows how fast a place is growing this week.',
    svg: '<svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M19 2.84998C12.6667 2.84998 7.75833 7.75831 7.75833 13.9333C7.75833 21.85 19 31.6666 19 31.6666C19 31.6666 30.2417 21.85 30.2417 13.9333C30.2417 7.75831 25.3333 2.84998 19 2.84998Z" fill="#007AFF"/><path d="M19 19.95V10.1333M23.1167 14.25L19 10.1333L14.8833 14.25" stroke-width="2.85" stroke-linecap="round" stroke-linejoin="round" stroke="white"/><path d="M19 36.8917C23.0225 36.8917 26.2833 35.9701 26.2833 34.8334C26.2833 33.6966 23.0225 32.775 19 32.775C14.9775 32.775 11.7166 33.6966 11.7166 34.8334C11.7166 35.9701 14.9775 36.8917 19 36.8917Z" fill="#007AFF" fill-opacity="0.35"/></svg>' },
  { y: 594, icon: 607, h: 'Know the story', d: 'Find out why a neighborhood is trending before you go.',
    svg: '<svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6.64999 4.75H31.35C33.25 4.75 34.8333 6.33333 34.8333 8.23333V24.225C34.8333 26.125 33.25 27.7083 31.35 27.7083H18.3667L11.0833 33.5667V27.7083H6.64999C4.74999 27.7083 3.16666 26.125 3.16666 24.225V8.23333C3.16666 6.33333 4.74999 4.75 6.64999 4.75Z" fill="#007AFF"/><path d="M10.1333 12.6667H27.8667M10.1333 19.3167H21.5333" stroke-width="2.85" stroke-linecap="round" stroke="white"/></svg>' },
];
// the list sheet: Figma's lists (327:8, 471:8458 …) at 226; swiped up it fills the screen (684:19468: sheet at 62)
const LIST_TOP = 226, LIST_FULL = 62;

// ---------- map framing, fitted to Figma's maps (tools: hotcheck fit, NTA outlines on the exports) ----------
// Figma's maps are turned so Manhattan stands upright: 15.2° zoomed out, 6-7° on a neighborhood.
// heading = compass bearing of screen-up. Overview: frames 469:7888..8294; home: frames 327:21/29/39
// (2D; the 3D frames keep the centre and heading and tilt 45°).
const OVERVIEW_POSE = { lat: 40.734091, lng: -73.987004, zoom: 12.647, pitch: 0, heading: 15.2 };
const HOME_POSE = {
  tribeca: { lat: 40.714594, lng: -74.009094, zoom: 14.507, heading: 6.88 },
  les: { lat: 40.71354, lng: -73.985367, zoom: 14.605, heading: 6.5 },
  midtown: { lat: 40.754847, lng: -73.982787, zoom: 14.297, heading: 6.15 },
};
// where Figma puts each neighborhood's label (the point under the label's centre on that map)
// Figma's tap targets for a neighborhood, centred on its label: "Read about …" on its own map (150 wide),
// "Explore …" zoomed out (96 wide; there its area's shape is a target too) — [w, h] in pt
const LABEL_HIT = {
  home: { tribeca: [150, 49], les: [150, 67], midtown: [150, 49] },
  overview: { tribeca: [96, 44], les: [96, 54], midtown: [96, 44] },
};
// Figma's category glyphs ("Category glyph / <symbol>", 464:7298-7310): 16-unit paths, white
const GLYPH16 = {
  'fork-knife': 'M6.2412 13.8955C6.6892 13.8955 6.9612 13.6395 6.9452 13.2235L6.8492 7.55952C6.8492 7.35152 6.9292 7.23952 7.0892 7.15952C7.7612 6.85552 8.0652 6.53552 8.0172 5.60752L7.8892 2.55152C7.8732 2.31152 7.7452 2.16752 7.5212 2.16752C7.2972 2.16752 7.1852 2.31152 7.1852 2.55152L7.2172 5.52752C7.2172 5.70352 7.1052 5.81552 6.9452 5.81552C6.7692 5.81552 6.6572 5.71952 6.6572 5.54352L6.5932 2.45552C6.5932 2.23152 6.4652 2.10352 6.2412 2.10352C6.0332 2.10352 5.9052 2.23152 5.8892 2.45552L5.8412 5.54352C5.8412 5.71952 5.7292 5.81552 5.5532 5.81552C5.3932 5.81552 5.2812 5.70352 5.2812 5.52752L5.3132 2.55152C5.3132 2.31152 5.1852 2.16752 4.9772 2.16752C4.7532 2.16752 4.6252 2.31152 4.6092 2.55152L4.4652 5.60752C4.4332 6.53552 4.7212 6.85552 5.4092 7.15952C5.5692 7.23952 5.6492 7.35152 5.6492 7.55952L5.5372 13.2235C5.5372 13.6395 5.8092 13.8955 6.2412 13.8955ZM10.2252 9.46352L10.1132 13.1915C10.1132 13.6395 10.3852 13.8955 10.8172 13.8955C11.2652 13.8955 11.5372 13.6555 11.5372 13.2395V2.48752C11.5372 2.23152 11.3612 2.10352 11.1692 2.10352C10.9772 2.10352 10.8492 2.19952 10.6732 2.43952C9.8572 3.57552 9.2972 5.78352 9.2972 7.76752V8.03952C9.2972 8.40752 9.4252 8.64752 9.6972 8.83952L9.9692 9.01552C10.1452 9.14352 10.2252 9.27152 10.2252 9.46352Z',
  'wineglass-fill': 'M7.992 14.0717C9.864 14.0717 10.984 13.5917 10.984 12.7757C10.984 12.0237 10.04 11.5597 8.44 11.4957V9.43173C10.44 9.27173 11.736 7.97573 11.736 6.08773C11.736 5.03173 11.304 3.65573 10.664 2.66373C10.344 2.18373 9.384 1.92773 7.992 1.92773C6.616 1.92773 5.64 2.18373 5.336 2.66373C4.696 3.65573 4.264 5.03173 4.264 6.08773C4.264 7.97573 5.56 9.27173 7.576 9.43173V11.4957C5.96 11.5597 5.016 12.0237 5.016 12.7757C5.016 13.5917 6.12 14.0717 7.992 14.0717ZM7.992 3.23973C6.888 3.23973 6.12 3.11173 6.12 2.93573C6.12 2.77573 6.904 2.64773 7.992 2.64773C9.096 2.64773 9.864 2.77573 9.864 2.93573C9.864 3.11173 9.112 3.23973 7.992 3.23973Z',
  'cup-and-saucer-fill': 'M7.792 10.5048H8.256C10.8 10.5048 12.512 8.77683 12.512 6.13683V5.09683C12.512 3.86483 10.704 3.04883 8.016 3.04883C5.344 3.04883 3.536 3.86483 3.536 5.09683V6.13683C3.536 8.69683 5.232 10.5048 7.792 10.5048ZM8.016 6.28083C5.968 6.28083 4.416 5.75283 4.416 5.09683C4.416 4.45683 5.968 3.92883 8.016 3.92883C10.08 3.92883 11.616 4.45683 11.616 5.09683C11.616 5.75283 10.08 6.28083 8.016 6.28083ZM11.936 8.24883H12.352C13.504 8.24883 14.192 7.65683 14.192 6.64883C14.192 5.65683 13.488 5.06483 12.352 5.06483H12V5.92883H12.352C12.976 5.92883 13.312 6.20083 13.312 6.64883C13.312 7.11283 12.96 7.38483 12.352 7.38483H11.936V8.24883ZM8 12.9528C11.872 12.9528 14.608 11.8488 14.608 10.2168C14.608 9.60883 14.208 9.06483 13.504 8.63283C13.184 8.77683 12.848 8.85683 12.432 8.85683C11.632 10.2808 10.144 11.1288 8.256 11.1288H7.792C5.664 11.1288 4.016 9.99283 3.296 8.21683C2.08 8.69683 1.392 9.38483 1.392 10.2168C1.392 11.8488 4.128 12.9528 8 12.9528Z',
  'bag-fill': 'M5.12001 13.1271H10.992C11.952 13.1271 12.512 12.5671 12.512 11.4951V6.32709C12.512 5.27109 11.952 4.71109 10.88 4.71109H5.12001C4.04801 4.71109 3.48801 5.25509 3.48801 6.32709V11.4951C3.48801 12.5671 4.04801 13.1271 5.12001 13.1271ZM5.92001 4.91909H6.88001C6.88001 4.23109 7.32801 3.73509 8.00001 3.73509C8.67201 3.73509 9.12001 4.23109 9.12001 4.91909H10.064C10.064 3.76709 9.18401 2.87109 8.00001 2.87109C6.81601 2.87109 5.92001 3.76709 5.92001 4.91909Z',
  'building-columns-fill': 'M3.216 6.07191H12.8C13.104 6.07191 13.28 5.84791 13.28 5.62391C13.28 5.44791 13.184 5.30391 12.992 5.17591L8.656 2.67991C8.448 2.56791 8.224 2.50391 8.016 2.50391C7.792 2.50391 7.568 2.56791 7.36 2.67991L3.024 5.17591C2.816 5.30391 2.736 5.44791 2.736 5.62391C2.736 5.84791 2.912 6.07191 3.216 6.07191ZM3.488 7.17591H4.848C5.056 7.17591 5.168 7.06391 5.168 6.85591V6.77591C5.168 6.56791 5.056 6.45591 4.848 6.45591H3.488C3.28 6.45591 3.152 6.56791 3.152 6.77591V6.85591C3.152 7.06391 3.28 7.17591 3.488 7.17591ZM3.744 11.6559H4.576V6.99991H3.744V11.6559ZM3.488 12.1999H4.848C5.056 12.1999 5.168 12.0879 5.168 11.8799V11.7999C5.168 11.5919 5.056 11.4799 4.848 11.4799H3.488C3.28 11.4799 3.152 11.5919 3.152 11.7999V11.8799C3.152 12.0879 3.28 12.1999 3.488 12.1999ZM6.048 7.17591H7.408C7.616 7.17591 7.728 7.06391 7.728 6.85591V6.77591C7.728 6.56791 7.616 6.45591 7.408 6.45591H6.048C5.84 6.45591 5.728 6.56791 5.728 6.77591V6.85591C5.728 7.06391 5.84 7.17591 6.048 7.17591ZM6.304 11.6559H7.136V6.99991H6.304V11.6559ZM6.048 12.1999H7.408C7.616 12.1999 7.728 12.0879 7.728 11.8799V11.7999C7.728 11.5919 7.616 11.4799 7.408 11.4799H6.048C5.84 11.4799 5.728 11.5919 5.728 11.7999V11.8799C5.728 12.0879 5.84 12.1999 6.048 12.1999ZM8.608 7.17591H9.968C10.176 7.17591 10.304 7.06391 10.304 6.85591V6.77591C10.304 6.56791 10.176 6.45591 9.968 6.45591H8.608C8.4 6.45591 8.288 6.56791 8.288 6.77591V6.85591C8.288 7.06391 8.4 7.17591 8.608 7.17591ZM8.88 11.6559H9.712V6.99991H8.88V11.6559ZM8.608 12.1999H9.968C10.176 12.1999 10.304 12.0879 10.304 11.8799V11.7999C10.304 11.5919 10.176 11.4799 9.968 11.4799H8.608C8.4 11.4799 8.288 11.5919 8.288 11.7999V11.8799C8.288 12.0879 8.4 12.1999 8.608 12.1999ZM11.168 7.17591H12.528C12.736 7.17591 12.864 7.06391 12.864 6.85591V6.77591C12.864 6.56791 12.736 6.45591 12.528 6.45591H11.168C10.96 6.45591 10.848 6.56791 10.848 6.77591V6.85591C10.848 7.06391 10.96 7.17591 11.168 7.17591ZM11.44 11.6559H12.272V6.99991H11.44V11.6559ZM11.168 12.1999H12.528C12.736 12.1999 12.864 12.0879 12.864 11.8799V11.7999C12.864 11.5919 12.736 11.4799 12.528 11.4799H11.168C10.96 11.4799 10.848 11.5919 10.848 11.7999V11.8799C10.848 12.0879 10.96 12.1999 11.168 12.1999ZM2.72 13.4959H13.264C13.52 13.4959 13.728 13.2879 13.728 13.0479C13.728 12.7919 13.52 12.5839 13.264 12.5839H2.72C2.464 12.5839 2.272 12.7919 2.272 13.0479C2.272 13.2879 2.464 13.4959 2.72 13.4959Z',
};
// Figma's map-control symbols (component 390:4659): globe.americas.fill and location.fill (20 x 20), and the
// Turnside symbol chart.line.uptrend.xyaxis (20 x 17.3684), each traced, at (12, 12) / (12, 13.5) in its 44 pt button
const GLOBE_SYMBOL = 'M8.51852 0H11.2963L11.4815 0.37037L13.1481 0.555556L13.8889 1.11111H14.4444L14.6296 1.48148H15L15.7407 2.22222H16.1111L17.7778 3.88889V4.25926L18.3333 4.62963V5L18.8889 5.55556V6.11111L19.4444 6.85185L19.6296 8.51852L20 8.7037V11.4815L19.6296 11.8519V12.4074H19.4444V13.5185L19.0741 13.7037L18.8889 14.6296L18.3333 15.1852V15.5556L17.963 15.7407V16.1111L15.7407 18.3333L15 18.5185L14.8148 18.8889H14.4444L13.7037 19.4444L12.4074 19.6296V20H7.40741V19.6296L6.11111 19.4444V19.2593L5 18.8889L4.81481 18.5185H4.44444L3.7037 17.7778H3.33333V17.4074L2.77778 17.2222L2.59259 16.6667H2.22222V16.2963L1.66667 15.9259L1.48148 15.1852L1.11111 15V14.6296L0.555556 13.8889L0.37037 12.5926H0V7.59259H0.37037L0.555556 6.2963H0.740741L1.11111 5.18518L1.48148 5L1.66667 4.25926L2.22222 3.88889L2.40741 3.33333H2.77778L2.96296 2.77778H3.33333L3.88889 2.03704H4.25926L5 1.2963L5.92593 1.11111L6.66667 0.555556L8.33333 0.37037L8.51852 0ZM11.2963 6.2963L11.6667 6.66667V7.22222H11.4815L11.2963 7.77778L10 7.96296V7.77778H9.44444L9.25926 7.40741L8.51852 7.22222L8.33333 7.96296L9.25926 8.88889H10.7407L11.2963 8.33333H12.2222L12.4074 8.7037H12.7778L13.5185 9.44444H13.8889L14.0741 10H14.4444V10.3704L14.8148 10.7407V11.6667H14.6296L14.4444 12.7778L14.0741 12.963L13.8889 13.7037L13.3333 14.0741L12.963 15L12.2222 15.5556L12.037 16.1111H11.6667L11.4815 16.6667L10.7407 16.8519L10.5556 17.2222H9.81481L9.44444 16.6667L8.88889 16.4815V15.3704L9.25926 15V14.0741L8.7037 13.8889L8.33333 13.3333H7.96296L7.59259 12.7778H7.22222V12.4074L6.66667 12.037V10.9259L7.03704 10.7407V10L3.88889 7.22222V6.85185L3.51852 6.66667L3.14815 5.74074L2.77778 5.92593V6.48148L2.22222 7.03704V7.96296H2.03704V8.51852H1.85185V9.62963H1.66667L2.22222 13.1481L2.77778 13.7037V14.2593L3.33333 14.6296V15L3.88889 15.3704V15.7407L4.25926 16.1111H4.62963L5 16.6667H5.37037L5.74074 17.2222H6.2963L6.85185 17.7778H7.77778L8.14815 18.1481H9.25926V18.3333H10.5556V18.1481H11.6667L12.037 17.7778H12.963L13.5185 17.2222H14.0741L14.4444 16.6667H14.8148L16.6667 14.8148V14.4444L17.2222 13.8889V13.3333L17.7778 12.5926V11.2963H17.963L17.7778 7.59259L17.2222 6.85185V6.2963L16.6667 5.92593V5.55556L15.9259 4.81481V4.44444H15.5556V4.07407H15.1852L14.8148 3.51852H14.4444L13.5185 4.62963H13.1481L12.963 5H12.5926L12.037 5.55556L11.2963 5.74074V6.2963Z';
const LOC_SYMBOL = 'M17.8431 0H18.6275V0.196078L19.6078 0.588235V0.980392L20 1.17647V2.35294L19.4118 3.13725V3.72549L18.8235 4.31373V5.09804L18.4314 5.29412L18.2353 6.27451L17.6471 6.86275V7.64706L17.2549 7.84314L17.0588 8.82353L16.4706 9.41177V10.1961L16.0784 10.3922L15.8824 11.3725L15.2941 11.9608V12.7451L14.902 12.9412L14.7059 13.9216L14.1176 14.5098V15.2941L13.7255 15.4902L13.5294 16.4706L12.9412 17.0588V17.8431L12.549 18.0392L12.3529 19.0196L11.1765 20H10V19.8039L9.41177 19.6078V19.2157L8.82353 18.4314V11.1765H1.56863V10.9804L0.588235 10.7843L0 10.1961V8.62745L0.980392 7.64706H1.56863L2.15686 7.05882H2.94118L3.13725 6.66667L4.5098 6.27451L4.70588 5.88235H5.4902L6.07843 5.29412L7.05882 5.09804L7.2549 4.70588H8.03922L8.62745 4.11765L9.60784 3.92157L9.80392 3.52941H10.5882L11.1765 2.94118L12.1569 2.7451L12.3529 2.35294H13.1373L13.7255 1.76471H14.3137L14.902 1.17647H15.6863L16.2745 0.588235H16.8627L17.2549 0.196078H17.8431V0Z';
// the intro's mark (owner, 2026-12-09: "Use smoothed mark"): the same outline with the pixel steps removed
const TS_SYMBOL_SMOOTH = 'M0.3509 0 L1.579 0 L2.1053 0.7018 L2.1053 8.2456 L4.9123 5.614 L6.1403 5.2632 L7.193 5.7895 L10.3509 9.2982 L10.8772 9.2982 L14.0351 6.1404 L14.0351 5.614 L12.6316 4.2105 L12.807 3.5088 L17.193 2.0175 L19.2982 2.0175 L19.6491 2.2807 L19.4737 4.2105 L18.4211 8.2456 L17.7193 8.9474 L15.4386 7.3684 L12.1053 11.0526 L11.4035 11.5789 L9.8246 11.5789 L5.7895 7.7193 L2.193 11.0526 L2.193 15.1754 L19.2982 15.1754 L20 15.9649 L19.6491 17.3684 L0 17.3684 L0 0.3509 Z';
const TS_SYMBOL = 'M0.350877 0H1.57895L1.75439 0.526316L2.10526 0.701754V8.24561H2.45614L4.91228 5.61404H5.26316L5.61404 5.26316H6.14035V5.4386L7.19298 5.78947L7.36842 6.31579H7.7193L7.89474 6.84211H8.24561L8.42105 7.36842L10.3509 9.29825H10.8772L14.0351 6.14035V5.61404L12.6316 4.21053L12.807 3.50877H13.1579L13.3333 3.15789L14.7368 2.98246L15.0877 2.63158H16.1404V2.45614L17.193 2.2807V2.10526L19.2982 1.92982L19.6491 2.2807L19.4737 4.21053L19.1228 4.5614V5.08772H18.9474V6.14035H18.7719L18.5965 7.19298H18.4211V8.24561L17.7193 8.94737L16.8421 8.59649L15.7895 7.36842H15.4386L15.2632 7.89474H14.9123L14.7368 8.42105H14.386L14.2105 8.94737H13.8596L13.6842 9.47368H13.3333L13.1579 10H12.807L12.6316 10.5263L12.1053 10.7018V11.0526H11.7544L11.4035 11.5789H9.82456L9.47368 11.0526H9.12281L8.42105 10.3509V10L7.89474 9.82456V9.47368L6.14035 7.7193H5.78947L4.21053 9.12281V9.47368L3.68421 9.64912V10L3.15789 10.1754V10.5263L2.63158 10.7018V11.0526H2.2807V11.4035H2.10526V15.0877L2.2807 15.2632H19.2982L20 15.9649V16.8421L19.6491 17.0175V17.3684H0V0.350877H0.350877V0Z';
const LABEL_AT = {
  tribeca: { overview: [40.720725, -74.008145], home: [40.717989, -74.007401] },
  les: { overview: [40.715143, -73.985392], home: [40.716119, -73.985198] },
  midtown: { overview: [40.759908, -73.977854], home: [40.762066, -73.981627] },
};

// ---------- small DOM helpers ----------
function el(tag, cls, parent, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  if (parent) parent.appendChild(n);
  return n;
}
function css(n, o) { for (const k in o) n.style[k] = typeof o[k] === 'number' && !/opacity|zIndex|flex|fontWeight/.test(k) ? o[k] + 'px' : o[k]; return n; }
function icon(name, w, h = w, color) {
  const i = document.createElement('i');
  i.className = 'ic';
  const u = `url("${asset(`assets/icons/${name}.png`)}")`;
  i.style.webkitMaskImage = u; i.style.maskImage = u;
  i.style.width = w + 'px'; i.style.height = h + 'px';
  if (color) i.style.color = color;
  return i;
}
// the SF Symbols the cards draw at Figma's exact size: each icon image's ink box (image px, then x, y, w, h as
// fractions), so glyph() can put the drawn ink on the box measured on the Figma exports
const INK = {
  xmark: [72, 68, 0.1111, 0.1029, 0.7778, 0.8088],
  'square-and-arrow-up': [76, 96, 0.1053, 0.1458, 0.7895, 0.7917],
  plus: [76, 72, 0.1053, 0.1389, 0.7368, 0.7778],
  ellipsis: [80, 28, 0.075, 0.25, 0.8125, 0.5357],
  'chevron-right': [44, 60, 0.25, 0.1, 0.6591, 0.8167],
  magnifyingglass: [84, 80, 0.0952, 0.1, 0.7857, 0.825],
};
function glyph(name, x, y, w, h, color) {
  const k = INK[name], i = k ? null : icon(name, w, h, color);
  if (i) { css(i, { position: 'absolute', left: x, top: y }); return i; }
  const [pw, ph, fx, fy, fw, fh] = k, s = (w / (fw * pw) + h / (fh * ph)) / 2, bw = pw * s, bh = ph * s;
  const g = icon(name, +bw.toFixed(2), +bh.toFixed(2), color);
  css(g, { position: 'absolute', left: +(x - fx * bw).toFixed(2), top: +(y - fy * bh).toFixed(2) });
  return g;
}
function logo(src, size) {
  const i = document.createElement('i');
  i.className = 'logo';
  css(i, { width: size, height: size, backgroundImage: `url("${LOGO[src]}")` });
  return i;
}
// the Turnside mark: the map control's own symbol (spec/toggle/turnside_symbol_on.svg), fitted into a w x h box
function tsMark(w, h, color, smooth) {
  const s = Math.min(w / 20, h / 17.3684), sw = +(20 * s).toFixed(3), sh = +(17.3684 * s).toFixed(3);
  const n = document.createElement('div');
  css(n, { position: 'absolute', width: w, height: h, color });
  n.innerHTML = `<svg width="${sw}" height="${sh}" viewBox="0 0 20 17.3684" style="position:absolute;left:${+((w - sw) / 2).toFixed(3)}px;top:${+((h - sh) / 2).toFixed(3)}px"><path d="${smooth ? TS_SYMBOL_SMOOTH : TS_SYMBOL}" fill="currentColor" fill-rule="${smooth ? 'nonzero' : 'evenodd'}"/></svg>`;
  return n;
}
const fmtPct = (v) => (v >= 0 ? '↑ ' : '↓ ') + Math.abs(v) + '%';
const norm = (s) => s.replace(/'/g, '’');

export function createTwin() {
  const clock = new Clock();
  const emitter = new EventTarget();
  let data = null, basemap = null, districts = null, cardsDb = null, opts = {}, host = null, shadow = null, root = null, bc = null;
  let projectorFn = null, photos = new Set(), hostScale = 1;

  // ---------- state (serializable) ----------
  const state = {
    screen: RESET_SCREEN, slug: 'tribeca-activity-3d', kind: 'home',
    nb: 'tribeca', category: 'all', turnside: true, perspective: '3d', activity: true,
    list: null, place: null, expanded: false, search: '', typing: false,
    via: null, // the all-categories list a card was opened from (its × goes back to that map)
  };

  // ---------- springs ----------
  const S = {
    top: new Spring(785, { response: 0.5, damping: 0.88 }),
    morph: new Spring(0, { response: 0.5, damping: 0.9 }),       // 0 = home tray, 1 = sheet
    chips: new Spring(1, { response: 0.35, damping: 1 }),
    controls: new Spring(1, { response: 0.3, damping: 1 }),
    tag: new Spring(1, { response: 0.3, damping: 1 }),
    legend: new Spring(0, { response: 0.3, damping: 1 }),
    tray: new Spring(1, { response: 0.25, damping: 1 }),
    // the camera in degrees: 1e-4 is 6-7 pt at card zoom, so the default rest point made the map jump at the end
    // of a move (and mid-move, when lat or lng settled first); 1e-6 is under 0.1 pt
    lat: new Spring(0, { response: 1.0, damping: 1, eps: 1e-6, veps: 1e-5 }),
    lng: new Spring(0, { response: 1.0, damping: 1, eps: 1e-6, veps: 1e-5 }),
    zoom: new Spring(15, { response: 1.0, damping: 1 }),
    pitch: new Spring(45, { response: 1.0, damping: 1 }),
    heading: new Spring(0, { response: 1.0, damping: 1 }),
    ts: new Spring(1, { response: 0.39, damping: 0.81 }),         // Turnside control lit: Figma's spring (k 260, c 26)
    intro: new Spring(0, { response: 0.45, damping: 1 }),         // the intro sheet: 0 = gone, 1 = up
  };
  const fades = []; // {node, spring, remove}
  let L = {}; // live DOM refs
  let sheetKind = 'tray', refTop = 785, cardLimits = null, pullTo = null, drag = null, bodyDrag = null, pinsModel = [], nbLabels = [];
  let listGrow = false; // a list's sheet is going to, at or coming back from full screen (frame())

  // =====================================================================
  // mount
  // =====================================================================
  let resizeObs = null, gfx = null, glassQueue = [];
  // glass: apply now if laid out (or fully sized by the caller); otherwise queue it and retry once the
  // content layer is attached or the host gets a size (a hidden element, or one not on the page yet)
  const sized = (o) => !!(o.w && o.h && o.r != null);
  function glass(node, kind, o = {}) { if (!((node.isConnected || sized(o)) && gfx.apply(node, kind, o))) glassQueue.push([node, kind, o]); }
  function flushGlass() {
    const q = glassQueue; glassQueue = [];
    for (const it of q) {
      if (it[0].getRootNode() !== shadow) continue; // part of a layer that was replaced: drop it
      if (!((it[0].isConnected || sized(it[2])) && gfx.apply(it[0], it[1], it[2]))) glassQueue.push(it);
    }
  }
  async function mount(container, o = {}) {
    opts = { mapMode: 'transparent', touchCircles: false, autoType: false, nbNames: true, mirror: false, ...o };
    // the show mode keeps the glass whatever the OS Reduce Transparency setting says (glass: 'auto' follows it)
    if (!opts.glass) opts.glass = opts.mapMode === 'transparent' ? 'lens' : 'auto';
    host = document.createElement('div');
    host.className = 'turnside-twin';
    container.appendChild(host);
    shadow = host.attachShadow({ mode: 'open' });
    el('style', null, shadow).textContent = CSS + GLASS_CSS;
    gfx = new GlassFX(shadow, detectTier(opts.glass));
    root = el('div', 'tw', shadow);
    if (opts.touchCircles || opts.hideCursor) root.classList.add('nocursor');
    if (opts.scale) setScale(opts.scale);

    data = await (await fetch(asset('../data/places.json'))).json();
    data.placeById = Object.fromEntries(data.places.map((p) => [p.id, p]));
    data.listById = Object.fromEntries(data.lists.map((l) => [l.id, l]));
    data.listByMap = Object.fromEntries(data.lists.map((l) => [l.map, l]));
    data.cards = {};
    for (const l of data.lists) for (const e of l.entries) { data.cards[e.card] = { l, e, expanded: false }; data.cards[e.expanded] = { l, e, expanded: true }; }
    data.cat = Object.fromEntries(data.categories.map((c) => [c.id, c]));
    data.nbById = Object.fromEntries(data.neighborhoods.map((n) => [n.id, n]));
    for (const l of data.lists) for (const e of l.entries) e._cat = l.cat;
    buildAllLists();
    try { (await (await fetch(asset('assets/photos/index.json'))).json()).forEach((h) => photos.add(h)); } catch (e) { /* no photos yet */ }
    // the rated place cards and their expanded cards, at Figma's own positions (tools/build_cards.py)
    try { cardsDb = await (await fetch(asset('assets/cards.json'))).json(); } catch (e) { console.warn('[twin] cards', e); cardsDb = null; }
    if (opts.mapMode === 'fallback') {
      try { basemap = await geo.loadBasemap(asset('assets/basemap.bin')); } catch (e) { console.warn('[twin] basemap', e); }
    }
    // the neighborhoods' areas (tools/build_districts.py): tinted on the offline map, and tap targets in every mode
    try {
      const d = await (await fetch(asset('assets/districts.json'))).json();
      districts = Object.fromEntries(Object.entries(d).map(([id, rings]) => [id, {
        rings,
        ll: rings.map((r) => { const o = []; for (let j = 0; j < r.length; j += 2) { const q = geo.toLatLng(r[j], r[j + 1]); o.push([q.lat, q.lng]); } return o; }),
      }]));
    } catch (e) { console.warn('[twin] districts', e); districts = null; }
    build();
    applyScreen(resolve(RESET_SCREEN), { instant: true });
    clock.on(frame);
    clock.start();
    try { bc = new BroadcastChannel('turnside'); } catch (e) { bc = null; }
    if (opts.mirror && bc) bc.onmessage = (m) => {
      const st = m.data && m.data.type === 'twin:state' && m.data.state;
      if (st && (st.screen !== state.screen || (st.via || null) !== state.via)) { state.via = st.via || null; goto(st.screen); }
    };
    if (window.ResizeObserver) { resizeObs = new ResizeObserver(measure); resizeObs.observe(host); }
    measure();
    frame(0);
    fire('twin:ready', { version: 1, glass: gfx.tier });
    // tell the site soon if something on its side flattens the glass (see TEAM.md "Twin <-> site")
    scheduleGlassCheck();
    warmGlass();
    return api;
  }
  // checked after mount and after every screen change; an issue is reported once, and only if it is
  // still there a second later (a fade on the site's side passes)
  let checkTimer = 0;
  const warned = new Set();
  function scheduleGlassCheck(delay = 800) {
    if (opts.mapMode !== 'transparent') return;
    clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      if (!root) return;
      const a = glassCheck(); if (a.ok) return;
      checkTimer = setTimeout(() => {
        if (!root) return;
        const fresh = glassCheck().issues.filter((x) => a.issues.includes(x) && !warned.has(x));
        fresh.forEach((x) => warned.add(x));
        if (fresh.length) console.warn('[twin] Liquid Glass check:\n  ' + fresh.join('\n  '));
      }, 1000);
    }, delay);
  }
  function glassCheck() {
    if (!gfx || !L.weather) return { tier: gfx ? gfx.tier : null, ok: false, issues: ['the twin is not mounted yet'] };
    const issues = [];
    const bare = ['weather', 'controls', 'look', 'gSheet'].filter((k) => !L[k].classList.contains('lg'));
    if (bare.length) issues.push(`no glass on: ${bare.join(', ')}`);
    if (gfx.tier === 'solid') issues.push('glass tier is "solid" (OS Reduce Transparency or glass:"solid"): mount with glass:"lens" for the show');
    if (gfx.tier === 'frost') issues.push('glass tier is "frost": this browser has no lens refraction (use Chrome or Edge)');
    if (!host.isConnected) issues.push('the twin is not on the page yet (its glass is applied once it is)');
    else if (gfx.tier === 'lens' && !/url\(/.test(getComputedStyle(L.weather).backdropFilter || '')) issues.push('the weather pill has no lens filter');
    if (glassQueue.length) issues.push(`${glassQueue.length} glass surface(s) still waiting for a size (is the twin mounted in a hidden element?)`);
    issues.push(...backdropRoots(host));
    return { tier: gfx.tier, ok: issues.length === 0, issues };
  }
  function setScale(s) { root.style.transform = `scale(${s})`; css(host, { width: 402 * s, height: 874 * s }); measure(); }
  function measure() {
    if (!root) return;
    if (glassQueue.length) flushGlass();
    const r = root.getBoundingClientRect();
    hostScale = r.width / 402 || 1;
    if (warmLater && r.width && r.height) warmLater(); // the list chips' warm-up waited for the host to get a size
    if (stripsOnSize && r.width && r.height) { stripsOnSize = false; stripsDue = true; placePins(); } // strips built without a layout: again, before this frame paints
    if (L.canvas) {
      const dpr = (window.devicePixelRatio || 1) * hostScale;
      L.canvas.width = Math.round(402 * dpr); L.canvas.height = Math.round(874 * dpr); L.dpr = dpr; L.mapDirty = true;
    }
  }

  // =====================================================================
  // static chrome
  // =====================================================================
  function build() {
    L.map = el('div', 'map', root);
    if (opts.mapMode === 'fallback') { L.canvas = el('canvas', null, L.map); L.ctx = L.canvas.getContext('2d'); }
    L.pins = el('div', 'pins', root);

    // status bar (above the intro sheet: z-index in styles.js)
    const st = el('div', 'abs status', root);
    L.contrast = el('div', 'contrast', st);
    el('div', 'time', st, '9:41');
    const r = el('div', 'r', st);
    r.append(icon('cellularbars', 19, 13), icon('wifi', 17, 13), icon('battery-100percent', 27, 13));

    // weather
    L.weather = el('div', 'abs weather', root);
    const t = el('div', 't', L.weather); t.append(icon('moon-fill', 15, 16)); el('span', null, t, '44°');
    const a = el('div', 'a', L.weather); el('span', null, a, 'AQI 42'); el('b', null, a);
    // Manhattan scale only (Figma "City information" 18,124 131x39; "Activity legend" 18,175 167x32)
    L.tag = el('div', 'abs nyc tap', root);
    el('span', null, L.tag, 'New York City'); L.tag.append(glyph('chevron-right', 117.7, 16.7, 4, 6.3, 'var(--ink)'));
    L.legend = el('div', 'abs legend', root);
    L.legendName = el('span', 'nm', L.legend);
    el('span', 'bar', L.legend);
    el('span', 'hi', L.legend, 'High');

    // map controls
    L.controls = el('div', 'abs controls', root);
    const b = (y, h) => { const n = el('div', 'b tap', L.controls); css(n, { top: y, height: h }); return n; };
    const sym = (n, d, x, y, w, h) => { const v = el('div', 'csym', n); css(v, { left: x, top: y, width: w, height: h }); v.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`; return v; };
    L.cGlobe = b(0, 45); sym(L.cGlobe, GLOBE_SYMBOL, 13, 13, 20, 20);
    L.c3d = b(45, 44); L.c3d.classList.add('b3d');
    L.cTs = b(89, 44); L.cTsBg = el('div', 'hlbg', L.cTs); tsDrawn = NaN; // new nodes: drawTs on the first frame, whatever the spring says
    sym(L.cTs, TS_SYMBOL, 13, 13.5, 20, 17.3684).classList.add('tssym');
    L.cLoc = b(133, 45); sym(L.cLoc, LOC_SYMBOL, 13, 12, 20, 20);
    onTap(L.c3d, () => { state.perspective = state.perspective === '3d' ? '2d' : '3d'; refreshHomeLike(); });
    onTap(L.cTs, () => { state.turnside = !state.turnside; if (!state.turnside) state.category = 'all'; refreshHomeLike(); });
    onTap(L.cLoc, () => { if (state.kind === 'home' && state.screen !== homeId()) goto(homeId()); });

    L.look = el('div', 'abs lookaround tap', root);
    L.look.append(icon('binoculars-fill', 24, 18));

    // home chips
    L.chips = el('div', 'abs chips', root);
    css(L.chips, { top: 731 });
    L.chipRow = el('div', 'crow', L.chips);

    // the one sheet (morphs from the home search tray)
    // one backdrop layer for both (src/glass.js morph: blur, lens and fill move from the tray's recipe
    // to the sheet's), and above it the tray's own rim and light, which fade out as the sheet's come in
    // (decor only, no backdrop, so its opacity cuts nothing off)
    L.sheet = el('div', 'abs sheet', root);
    L.gSheet = el('div', 'sheetglass', L.sheet);
    L.gTray = el('div', 'sheetglass', L.sheet);
    L.handle = el('div', 'handle', L.sheet);
    L.layer = null;

    // fixed layers above the sheet
    L.toolbar = el('div', 'abs toolbar', root);
    toolbarGlyphs(false);
    L.homeind = el('div', 'abs homeind', root);
    buildIntro();
    L.touches = el('div', 'pins touches', root);

    sheetDrag();
    if (opts.touchCircles) touchLayer();
    // tapping a neighborhood opens its pins, on Figma's targets: the box around its label (LABEL_HIT); zoomed
    // out, its area too (Figma's district shapes). Labels take no pointer events of their own: one handler here.
    onTap(L.map, (ev, pt) => {
      if (state.kind !== 'home' || !state.turnside || !nbLabels.length) return;
      const sc = resolve(state.screen), ov = !!(sc && sc.overview);
      const proj = projectorFn || geo.projector2D(getPose());
      let hit = null, hd = Infinity;
      for (const lb of nbLabels) {
        if (!lb.node || lb.node.style.visibility === 'hidden') continue;
        const q = proj(lb.at[0], lb.at[1]); if (q.visible === false) continue;
        const [w, h] = LABEL_HIT[ov ? 'overview' : 'home'][lb.nb.id] || [150, 49];
        const dx = Math.abs(pt.x - q.x), dy = Math.abs(pt.y - q.y);
        if (dx <= w / 2 && dy <= h / 2 && dx + dy < hd) { hd = dx + dy; hit = lb; }
      }
      if (hit) return openNeighborhood(hit.nb.id);
      if (!ov || !districts) return;
      for (const lb of nbLabels) {
        const d = districts[lb.nb.id];
        if (d && d.ll.some((ring) => inside(ring.map(([la, ln]) => proj(la, ln)), pt))) return openNeighborhood(lb.nb.id);
      }
    }, { press: false });

    // Liquid Glass (Figma values, src/glass.js)
    glass(L.weather, 'chrome', { w: 68, h: 49, r: 14, depth: 9 });
    glass(L.controls, 'chrome', { w: 46, h: 178, r: 23, depth: 15 });
    glass(L.look, 'chrome', { w: 46, h: 46, r: 23, depth: 12 });
    glass(L.tag, 'chip', { w: 131, h: 39, r: 19.5 });
    glass(L.legend, 'chip', { w: 167, h: 32, r: 16 });
    glass(L.toolbar, 'control', { w: 146, h: 47, r: 23.5, rim: 'none' });
    glass(L.gSheet, 'sheet', { w: 392, h: 611, r: 32, dynamic: true, shadow: false, bleed: 1 });
    glass(L.gTray, 'tray', { w: 354, h: 65, r: 32, shadow: false, dynamic: true, decor: true });
  }

  // v1.5: the intro sheet (Figma 712:20739): a dim over the map, a white sheet from y 62 with the Turnside mark, three
  // rows and Continue (Tribeca, Turnside off, 3D). Above the twin's chrome and below the status bar and home
  // indicator; no glass, so its fade is the dim's colour and the sheet's slide
  function buildIntro() {
    const o = L.intro = el('div', 'abs intro', root); css(o, { pointerEvents: 'none', visibility: 'hidden' });
    L.introDim = el('div', 'dim', o);
    const sh = L.introSheet = el('div', 'isheet', o);
    const at2 = (n, x, y) => css(n, { position: 'absolute', left: x, top: y - 62 });
    const c = el('div', 'mark', sh); at2(c, 153, 158);
    const mk = tsMark(48, 42, '#0069ce', true); at2(mk, 177, 185); sh.append(mk);
    const t = el('div', 'title', sh); at2(t, 24, 278); el('span', null, t, 'Introducing'); el('br', null, t); el('span', 'ts', t, 'Turnside');
    for (const r of INTRO_ROWS) {
      const i = el('div', 'ic38', sh); at2(i, 46, r.icon); i.innerHTML = r.svg;
      at2(el('div', 'h', sh, r.h), 100, r.y);
      at2(el('div', 'd', sh, r.d), 100, r.y + 24);
    }
    const b = el('div', 'btn primary', sh); at2(b, 22, 780); css(b, { width: 358 }); el('span', null, b, 'Continue');
    const hit = el('div', 'hit tap', sh); at2(hit, 22, 776); css(hit, { width: 358, height: 56 });
    hit.addEventListener('pointerdown', () => { b.style.opacity = '0.62'; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) hit.addEventListener(ev, () => { b.style.opacity = ''; });
    onTap(hit, () => { if (state.kind === 'intro') goto(INTRO_NEXT); }, { press: false });
  }
  function drawIntro(v) {
    const c = clamp(v, 0, 1);
    L.intro.style.visibility = c < 0.002 ? 'hidden' : '';
    L.introDim.style.background = `rgba(0,0,0,${(0.28 * c).toFixed(4)})`;
    L.introSheet.style.transform = v >= 1 ? '' : `translateY(${((1 - v) * 812).toFixed(2)}px)`;
    L.contrast.style.opacity = c <= 0 ? '' : String(+(1 - c).toFixed(4)); // the status bar's white wash is off over the dim
  }

  const CHIP_W = { all: 51, food: 88, nightlife: 113, coffee: 100, shopping: 120, culture: 104 };
  // The glass shapes the screens after home need, built one shape (its two maps) per idle slice after mount, in
  // stage order: the search field, the 40 pt close/share button (cards, lists, maps), the list chips and the home
  // chips. The maps are the same strings the first swap would build; a swap that comes first just builds its own.
  let warmLater = null, warmGen = 0; // warmLater: set while the list chips wait for a size (hidden or detached host)
  function warmGlass() {
    warmLater = null;
    const gen = ++warmGen; // destroy() and the next mount end this loop
    if (gfx.tier === 'solid') return;
    const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 50));
    const jobs = [() => gfx.warm('control', 285, 47, 23.5), () => gfx.warm('control', 40, 40, 20), listChips];
    for (const id in CHIP_W) jobs.push(() => gfx.warm('chip', CHIP_W[id], 36, 18));
    let queued = false;
    // list chips size to their label (the font), so measure one hidden row of them: none selected, all six glass
    function listChips() {
      const box = el('div', 'chips plain'), row = el('div', 'crow', box);
      css(box, { position: 'absolute', top: 0, left: 0, visibility: 'hidden', pointerEvents: 'none' });
      chipsRow(row, null, () => {}, true);
      glassQueue = glassQueue.filter((it) => !box.contains(it[0])); // measured only: their glass is never applied
      root.appendChild(box);
      const sizes = [...row.children].map((c) => [c.offsetWidth, c.offsetHeight, parseFloat(getComputedStyle(c).borderTopLeftRadius) || 0]);
      box.remove();
      if (sizes.some((s) => !s[0] || !s[1])) { // hidden or detached: go on; measure() queues this again once the host has a size
        warmLater = () => { warmLater = null; if (gen !== warmGen) return; jobs.unshift(listChips); if (!queued) next(); };
        return;
      }
      jobs.unshift(...sizes.map(([w, h, r]) => () => gfx.warm('chip', w, h, r)));
    }
    function next() { queued = true; idle(() => { queued = false; if (!root || gen !== warmGen || !jobs.length) return; jobs.shift()(); next(); }); }
    next();
  }
  function chipsRow(parent, current, onPick, plain) {
    parent.innerHTML = '';
    const mk = (id, label, color, glyph) => {
      const c = el('div', 'chip tap' + (id === 'all' ? ' all' : ''), parent);
      if (!plain && CHIP_W[id]) css(c, { width: CHIP_W[id] }); // Figma widths: the glass no longer depends on the font
      if (glyph) { const d = el('span', 'dot', c); d.style.background = color; d.append(icon(glyph, 15)); }
      el('span', null, c, label);
      if (id === current) { c.classList.add('on'); c.style.background = id === 'all' ? 'var(--blue)' : color; }
      else glass(c, 'chip', plain ? { onSheet: true } : {});
      onTap(c, () => { if (id !== current) onPick(id); });
    };
    mk('all', 'All', null, null);
    for (const c of data.categories) mk(c.id, c.name, c.color, c.glyph);
  }

  // =====================================================================
  // screens
  // =====================================================================
  function homeId(s = state) {
    const key = `${s.nb}/${s.turnside ? 'on' : 'off'}/${s.perspective}`;
    return HOME_IDS[key] || `twin:home/${s.nb}/${s.turnside ? 'activity' : 'maps'}-${s.perspective}`;
  }
  // ---------------------------------------------------------------------
  // "All" maps and lists (v1.5: Figma 447:7313 / 447:7595 / 447:7871, lists 327:8 / 327:34 / 327:44): every place
  // of the neighborhood once, in Figma's order (places.json "all", from tools/build_places.py). The map shows the
  // places Figma pins there, on Figma's exact tips (entry.at) with its labels (labelAt, valueOnly) and, for a
  // value-only label, the name Apple's map prints (appleName); entry.at null = not pinned there.
  // ids: twin:map/<nb>/all, twin:list/<nb>/all (one tap on a neighborhood from the activity map opens the map)
  // ---------------------------------------------------------------------
  function buildAllLists() {
    data.allByNb = {};
    for (const a of data.all || []) {
      const entries = a.entries.map((x) => ({ ...x, _cat: x.cat }));
      const l = { id: a.id, map: a.map, slug: `${a.nb}-all`, nb: a.nb, cat: 'all', title: a.title, count: entries.length, entries,
        heroPlace: a.heroPlace, heroPhoto: a.hero, mapPose: { ...a.mapPose }, figma: a.figma, synthetic: true };
      l.byPlace = Object.fromEntries(entries.map((e) => [e.place, e]));
      data.listById[l.id] = l; data.listByMap[l.map] = l; data.allByNb[a.nb] = l;
      // a place with no category list (Burger Joint) has its card here
      for (const e of entries) if (!data.cards[e.card]) { data.cards[e.card] = { l, e, expanded: false }; data.cards[e.expanded] = { l, e, expanded: true }; }
    }
  }
  // where a list's map draws a place: an All map pins it on Figma's tip; everywhere else, its own point
  function llOf(l, place) {
    const x = l && l.synthetic && l.byPlace[place];
    if (x && x.at) return x.at;
    const p = data.placeById[place];
    return [p.lat, p.lng];
  }
  const catOf = (l, e) => data.cat[(e && e._cat) || l.cat];
  // one tap on a neighborhood (its label or its area on the Turnside map): straight to its pins
  function openNeighborhood(nbId) {
    const l = state.category === 'all' ? data.allByNb[nbId] : data.lists.find((x) => x.nb === nbId && x.cat === state.category);
    if (l) goto(l.map);
  }

  function resolve(id) {
    for (const k in HOME_IDS) if (HOME_IDS[k] === id) { const [nb, on, p] = k.split('/'); return { id, kind: 'home', nb, turnside: on === 'on', perspective: p, category: 'all' }; }
    let m = /^twin:home\/(\w+)\/(activity|maps)-(2d|3d)$/.exec(id);
    if (m) return { id, kind: 'home', nb: m[1], turnside: m[2] === 'activity', perspective: m[3], category: 'all' };
    for (const c in OVERVIEW) if (OVERVIEW[c] === id) return { id, kind: 'home', category: c, turnside: true, overview: true };
    if (id === SEARCH) return { id, kind: 'search' };
    if (id === RESULTS) return { id, kind: 'results' };
    for (const nb in CONTEXT) if (CONTEXT[nb] === id) return { id, kind: 'context', nb, list: data.allByNb[nb] };
    // the intro sheet sits over Tribeca with Turnside off (3D), the screen its Continue opens
    if (id === INTRO) return { id, kind: 'intro', nb: 'tribeca', turnside: false, perspective: '3d', category: 'all' };
    if (data.listById[id]) return { id, kind: 'list', list: data.listById[id] };
    if (data.listByMap[id]) return { id, kind: 'map', list: data.listByMap[id] };
    if (data.cards[id]) {
      const c = data.cards[id], via = state.via && data.listById[state.via];
      return { id, kind: 'card', list: c.l, entry: c.e, expanded: c.expanded, via: via && via.byPlace && via.byPlace[c.e.place] ? via : null };
    }
    return null;
  }
  function slugOf(sc) {
    switch (sc.kind) {
      case 'home': return sc.overview ? `manhattan-${sc.category}` : `${state.nb}-${state.turnside ? 'activity' : 'maps'}-${state.perspective}`;
      case 'search': return 'search-turnside';
      case 'results': return 'search-nightlife';
      case 'list': return `${sc.list.slug}-list`;
      case 'map': return `${sc.list.slug}-on-map`;
      case 'card': return `${sc.entry.place}-${sc.list.slug}${sc.expanded ? '-expanded' : ''}`;
      case 'context': return `${sc.nb}-neighborhood`;
      case 'intro': return 'turnside-intro';
    }
  }

  function goto(id, o = {}) {
    const sc = resolve(id);
    if (!sc) { console.warn('[twin] unknown screen', id); return false; }
    applyScreen(sc, o);
    return true;
  }

  function applyScreen(sc, o = {}) {
    const prevKind = state.kind;
    const instant = !!o.instant;
    navAt = performance.now();
    releasePress(); // a finger resting on the old screen holds nothing on the new one
    clock.clearTimers();
    state.typing = false;
    state.kind = sc.kind;
    state.expanded = false;
    if (sc.kind === 'home' || sc.kind === 'intro') {
      if (sc.nb) state.nb = sc.nb;
      if (sc.turnside !== undefined) state.turnside = sc.turnside;
      if (sc.perspective) state.perspective = sc.perspective;
      state.category = sc.category || 'all';
      state.list = null; state.place = null; state.search = '';
    } else if (sc.kind === 'list' || sc.kind === 'map' || sc.kind === 'card') {
      state.list = sc.list.id; state.nb = sc.list.nb; state.category = sc.list.cat;
      if (sc.kind !== 'card') state.via = sc.list.synthetic ? sc.list.id : null;
      else if (!sc.via) state.via = null;
      state.place = sc.entry ? sc.entry.place : null;
      state.expanded = !!sc.expanded;
    } else if (sc.kind === 'context') {
      // opened from its All map's link it keeps that list in state.via, and × goes back there; from goto(), home
      state.nb = sc.nb; state.category = 'all'; state.list = null; state.place = null;
      if (state.via !== sc.list.id) state.via = null;
    } else if (sc.kind === 'results') {
      state.search = 'nightlife';
    } else if (sc.kind === 'search') {
      state.search = o.keepText ? state.search : '';
    }
    state.screen = sc.id;
    state.slug = slugOf(sc);

    // a finger left on the old sheet (dragging it, or scrolling a card's details) holds nothing on the new screen
    if (drag || bodyDrag) { drag = null; bodyDrag = null; suppressTap = false; }
    // the old card's layouts keep their look while they fade out: frame() animates only the new card's
    L.cardCol = L.cardExp = L.cardBody = L.cardDetails = null;
    L.listScroll = L.listFoot = L.listInner = null; // the same for a list's scroll view and its Show on map button
    // a new list grows toward full screen only if the old sheet was a list above 226 (a chip on a full-screen
    // list); from a map (473:8554's Show list or swipe, as in L5, even a long swipe let go above 226) it rides the
    // sheet as in v1.4. sheetKind still holds the old sheet's kind here. See frame().
    listGrow = sheetKind === 'list' && S.top.value < LIST_TOP - 0.5;
    // sheet content
    const content = buildContent(sc);
    swapLayer(content.node, instant || (prevKind === 'card' && sc.kind === 'card' && o.sameCard));
    flushGlass();
    sheetKind = content.kind;
    refTop = content.top;
    cardLimits = content.limits || null;
    pullTo = content.pull || null; // a sheet that opens another screen when pulled up (map -> list)
    const top = sc.kind === 'card' && sc.expanded ? content.limits[0] : content.top;
    const homeLike = sc.kind === 'home' || sc.kind === 'intro'; // the intro sheet covers 327:20 (its Continue)
    if (instant) { S.top.set(top); S.morph.set(homeLike ? 0 : 1); }
    else { S.top.to(top, { response: 0.5, damping: 0.88 }); S.morph.to(homeLike ? 0 : 1, { response: 0.5, damping: 0.9 }); }
    tgt(S.intro, sc.kind === 'intro' ? 1 : 0, instant);
    L.intro.style.pointerEvents = sc.kind === 'intro' ? 'auto' : 'none';

    // chrome targets
    tgt(S.chips, homeLike && state.turnside ? 1 : 0, instant);
    tgt(S.tray, homeLike ? 1 : 0, instant);
    tgt(S.tag, homeLike && sc.overview ? 1 : 0, instant);
    tgt(S.legend, homeLike && state.category !== 'all' ? 1 : 0, instant);
    tgt(S.controls, sc.kind === 'list' ? 0 : 1, instant); // Figma lists have no control stack
    if (homeLike) {
      chipsRow(L.chipRow, state.category, (c) => {
        if (c === 'all') goto(homeId()); else goto(OVERVIEW[c]);
      });
      if (state.category !== 'all') L.legendName.textContent = data.cat[state.category].name;
    }
    if (homeLike || sc.kind === 'search' || sc.kind === 'results') state.via = null;
    // Figma: search, lists, maps and cards sit on a flat 2D map; Turnside lists keep the activity control lit
    const flat = !(homeLike && !sc.overview && state.perspective === '3d');
    state.activity = sc.kind === 'list' || sc.kind === 'map' || sc.kind === 'card' || sc.kind === 'context' || (homeLike && state.turnside);
    L.c3d.textContent = flat ? '3D' : '2D';
    tgt(S.ts, state.activity ? 1 : 0, instant); // frame() draws it (lit: the blue circle and symbol)

    // pose + map overlays
    setPose(poseOf(sc), instant);
    pinsModel = pinsOf(sc);
    nbLabels = labelsOf(sc); if (L) L.mapDirty = true; // tints follow the labels' numbers
    buildPins(instant);

    if (sc.kind === 'search' && opts.autoType && !o.keepText) clock.after(0.55, startTyping);
    emitScreen();
  }
  function tgt(s, v, instant) { if (instant) s.set(v); else s.to(v); }
  // opacity for glass: hidden when (almost) gone, so the browser skips its backdrop filter
  function show(n, v) { v = clamp(v, 0, 1); n.style.opacity = v >= 0.999 ? '' : String(+v.toFixed(4)); n.style.visibility = v < 0.004 ? 'hidden' : ''; }
  // × on a list or its pins map: Figma goes to the category's Manhattan map (471:8458, 473:8554 -> 469:7988);
  // a neighborhood's All list and map go home
  function closeList(l) {
    state.category = l.cat;
    goto(l.cat !== 'all' && state.turnside && OVERVIEW[l.cat] ? OVERVIEW[l.cat] : homeId());
  }
  function refreshHomeLike() {
    if (state.kind !== 'home') return;
    goto(state.category === 'all' || !state.turnside ? homeId() : OVERVIEW[state.category]);
  }

  // crossfade sheet content
  // leaving: no taps; any fade still bringing it in is dropped, and it fades out from where it is
  // (a second screen change mid-fade would otherwise leave it at full opacity over the new one)
  function fadeOut(node, response, instant) {
    node.style.pointerEvents = 'none';
    for (let i = fades.length - 1; i >= 0; i--) if (fades[i].node === node) fades.splice(i, 1);
    if (instant) { node.remove(); return; }
    const o = node.style.opacity, from = o === '' ? 1 : clamp(+o, 0, 1);
    fades.push({ node, spring: new Spring(from, { response, damping: 1 }).to(0), remove: true });
  }
  function swapLayer(node, instant) {
    const old = L.layer;
    L.layer = node;
    L.sheet.appendChild(node);
    if (old) fadeOut(old, 0.22, instant);
    if (instant) node.style.opacity = 1;
    else { const sp = new Spring(0, { response: 0.3, damping: 1 }).to(1); node.style.opacity = 0; node.style.pointerEvents = 'none'; fades.push({ node, spring: sp, delay: 0.06, taps: true }); } // taps once mostly visible
  }

  // ---------------------------------------------------------------------
  // content builders. Coordinates are Figma frame coordinates; each layer is
  // offset by its reference sheet top so it rides the sheet.
  // ---------------------------------------------------------------------
  function layer(top) { const n = el('div', 'content'); n.dataset.top = top; n._top = top; return n; }
  function at(n, x, y, top) { return css(n, { left: x, top: y - top }); }
  function text(parent, cls, s, x, y, top, extra) { const n = el('div', 't ' + (cls || ''), parent, s); at(n, x, y, top); if (extra) css(n, extra); return n; }

  function buildContent(sc) {
    switch (sc.kind) {
      case 'home': return homeContent();
      case 'search': return searchContent(false);
      case 'results': return searchContent(true);
      case 'list': return listContent(sc.list);
      case 'map': return mapContent(sc.list);
      case 'card': return cardContent(sc.list, sc.entry, sc.via);
      case 'context': return contextContent(sc.nb);
      case 'intro': return homeContent();
    }
  }

  function homeContent() {
    const top = 783, n = layer(top);
    // tray contents in frame coords (Figma tray at 24,783, 354x65)
    // inner field: a lighter pill with a white rim inside the glass tray (Figma 327:22: 36,796 269x39)
    const f = el('div', 'abs tap', n); css(f, { left: 36, top: 13, width: 269, height: 39, borderRadius: 19.5, background: 'rgba(246,246,243,.42)', boxShadow: 'inset 0 0 0 .75px rgba(255,255,255,.62)', display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '12px', fontSize: '17px', color: 'rgba(0,0,0,.72)' });
    f.append(icon('magnifyingglass', 19, 18)); el('span', null, f, 'Apple Maps');
    const mic = icon('mic-fill', 15, 19, 'rgba(0,0,0,.6)'); css(mic, { position: 'absolute', left: 278, top: 22 }); n.append(mic);
    const me = el('div', 'abs', n); css(me, { left: 326, top: 12, width: 40, height: 40, borderRadius: 20, background: '#E3E3E8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A1A1A8' });
    me.append(icon('person-crop-circle-fill', 40, 40));
    onTap(f, () => goto(SEARCH));
    return { node: n, top, kind: 'tray' };
  }

  function searchContent(results) {
    const top = 258, n = layer(top);
    const fld = el('div', 'sfield tap', n); css(fld, { left: 21, top: 24, width: 285, height: 47 });
    glass(fld, 'control', { w: 285, h: 47, r: 23.5, onSheet: true });
    // Figma 475:8595: the magnifier's ink is 17.7 pt square, gray; the text is 18 pt with a little tracking, as measured
    const sp = el('span', null, fld); css(sp, { width: 22, height: 17, flex: 'none' }); // Figma: the text's ink starts at x 66
    fld.append(glyph('magnifyingglass', 14.7, 14.7, 17.7, 17.7, '#666d75'));
    L.fieldText = el('span', results || state.search ? '' : 'ph', fld, results ? 'nightlife' : (state.search || 'Search Maps'));
    L.caret = el('span', 'caret', fld); L.caret.style.opacity = 0;
    const cancel = el('div', 'cancel tap', n, 'Cancel'); css(cancel, { left: 322, top: 35 });
    onTap(cancel, () => goto(homeId()));
    onTap(fld, () => { if (!results && !state.typing) startTyping(); });

    if (!results) {
      const h = el('div', 't h1', n); css(h, { left: 27, top: 94, display: 'flex', alignItems: 'center', gap: '8px' });
      h.append(icon('chart-line-uptrend-xyaxis', 20, 18, 'var(--blue)')); el('span', null, h, 'Trending Nearby');
      data.categories.forEach((c, i) => {
        const b = el('div', 'catbtn tap', n); css(b, { left: 27 + i * 71, top: 137 });
        const d = el('div', 'c', b); d.style.background = c.color; d.append(icon(c.glyph, 24));
        el('div', null, b, c.name);
        onTap(b, () => { if (OVERVIEW[c.id]) { state.turnside = true; state.category = c.id; goto(OVERVIEW[c.id]); } }); // Figma: the category's Manhattan map
      });
      text(n, 'h2', 'Neighborhoods', 25, 504 - 12, top);
      data.neighborhoods.forEach((nb, i) => {
        const y = 305 + i * 66; // sheet-relative row centers
        const row = el('div', 'row tap', n); css(row, { top: y - 33, height: 66 });
        const ic = icon('map-fill', 22, 20, 'var(--blue)'); css(ic, { position: 'absolute', left: 30, top: 23 }); row.append(ic);
        const nm = el('div', 't b17', row, nb.name); css(nm, { left: 68, top: 22 });
        const v = el('div', 't ' + (nb.change >= 0 ? 'up' : 'down'), row, fmtPct(nb.change)); css(v, { right: 54, top: 23, fontSize: '16px' });
        row.append(glyph('chevron-right', 361.8, 26.2, 7.4, 12.7, '#666d75'));
        if (i < 2) { const s = el('div', 'sep', row); css(s, { left: 68, top: 65, width: 310 }); }
        onTap(row, () => { state.nb = nb.id; state.category = 'all'; goto(homeId()); });
      });
    } else {
      const h = el('div', 't h1', n); css(h, { left: 27, top: 94, display: 'flex', alignItems: 'center', gap: '8px' });
      h.append(icon('chart-line-uptrend-xyaxis', 20, 18, 'var(--blue)')); el('span', null, h, 'Turnside');
      const night = data.cat.nightlife;
      const rows = data.search.nightlife.turnside;
      rows.forEach((r, i) => {
        const y = 132 + i * 62;
        const row = el('div', 'row tap', n); css(row, { top: y, height: 62 });
        const ic = el('div', 'rowicon', row); css(ic, { left: 28, top: 15 });
        if (r.kind === 'map') { ic.style.background = 'var(--blue)'; ic.append(icon('chart-line-uptrend-xyaxis', 21, 19)); }
        else { ic.style.background = night.color; ic.append(icon(night.glyph, 16)); }
        const t1 = el('div', 't b17', row, r.title); css(t1, { left: 67, top: 12 });
        const d = el('div', 't s13', row); css(d, { left: 67, top: 35 });
        d.append('Turnside  ·  ');
        if (r.kind === 'map') { const u = el('span', 'up', d, r.detail.split(' in ')[0]); d.append(' in Tribeca'); } else d.append(r.detail);
        row.append(glyph('chevron-right', 361.8, 25.2, 7.4, 12.7, '#666d75'));
        const s = el('div', 'sep', row); css(s, { left: 67, top: 61, width: 311 });
        onTap(row, () => goto(r.to));
      });
      text(n, 'h2', 'Places', 25, 277 + top, top);
      const nl = data.listById['471:8458'];
      data.search.nightlife.places.forEach((pid, i) => {
        const e = nl.entries.find((x) => x.place === pid);
        const y = 316 + i * 62;
        const row = el('div', 'row tap', n); css(row, { top: y, height: 62 });
        const ic = el('div', 'rowicon', row); css(ic, { left: 28, top: 15, background: night.color }); ic.append(icon(night.glyph, 16));
        const t1 = el('div', 't b17', row, norm(e.name)); css(t1, { left: 67, top: 12 });
        const d = el('div', 't s13', row); css(d, { left: 67, top: 35 });
        el('span', 'up', d, fmtPct(e.growth)); d.append(`  ·  ${e.type}  ·  Tribeca`);
        row.append(glyph('chevron-right', 361.8, 25.2, 7.4, 12.7, '#666d75'));
        if (i < 2) { const s = el('div', 'sep', row); css(s, { left: 67, top: 61, width: 311 }); }
        onTap(row, () => goto(e.card));
      });
    }
    return { node: n, top, kind: 'sheet' };
  }

  function listContent(l) {
    const top = LIST_TOP, n = layer(top), cat = l.synthetic ? { color: '#0068cc', glyph: 'chart-line-uptrend-xyaxis' } : data.cat[l.cat], nb = data.nbById[l.nb];
    // the scroll view runs from 15 pt under the sheet's top to 773 (frame() keeps that as the sheet moves)
    const sc = el('div', 'scroll listbody', n); css(sc, { left: 0, top: 241 - top, height: 532 });
    const inner = el('div', null, sc); css(inner, { position: 'relative', height: 64 * l.count + 273 + 10 });
    L.listInner = inner; L.listInnerH = 64 * l.count + 273 + 10; L.listFade = 0;
    // hero
    const hero = el('div', 'hero', inner);
    const hp = l.heroPlace && data.placeById[l.heroPlace], hph = l.heroPhoto || (hp && hp.photo);
    if (hph && photos.has(hph)) { const im = el('img', null, hero); im.src = asset(`assets/photos/${hph}.jpg`); }
    else { hero.style.background = `linear-gradient(135deg, ${cat.color}, ${shade(cat.color, -0.28)})`; const g = icon(cat.glyph, 96); css(g, { position: 'absolute', right: 26, top: 22, color: 'rgba(255,255,255,.28)' }); hero.append(g); }
    el('div', 'shade', hero);
    const k = el('div', 't', hero, `Turnside · ${l.count} places`); css(k, { left: 16, top: 66, fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,.88)' });
    const tt = el('div', 't', hero, l.title); css(tt, { left: 15, top: 88, fontSize: '24px', fontWeight: 700, color: '#fff', letterSpacing: '-.2px' });
    // Figma 471:8458: a light glass close button over the photo, black ×
    const x = el('div', 'circbtn tap', inner); css(x, { left: 333, top: 14 }); x.append(glyph('xmark', 10.7, 10.7, 18.6, 18.6, 'var(--ink)'));
    glass(x, 'control', { w: 40, h: 40, r: 20 });
    onTap(x, () => closeList(l));
    // chips
    const chips = el('div', 'chips plain', inner); css(chips, { position: 'absolute', top: 163, left: 0 });
    const row = el('div', 'crow', chips);
    chipsRow(row, l.cat, (c) => {
      const nl = c === 'all' ? data.allByNb[l.nb] : data.lists.find((z) => z.nb === l.nb && z.cat === c);
      if (nl && nl.id !== l.id) goto(nl.id);
    }, true);
    // sort
    const seg = el('div', 'seg', inner); css(seg, { top: 215 });
    const on = el('div', 'on', seg);
    const o1 = el('div', 'o', seg, 'Trending'); css(o1, { left: 3 });
    const o2 = el('div', 'o tap', seg, 'Top rated'); css(o2, { left: 178 });
    onTap(o2, () => { css(on, { left: 179 }); });
    onTap(o1, () => { css(on, { left: 3 }); });
    // rows
    l.entries.forEach((e, i) => {
      const y = 273 + i * 64;
      const p = data.placeById[e.place];
      const r = el('div', 'row tap', inner); css(r, { top: y, height: 64 });
      const th = el('div', 'thumb', r); css(th, { left: 24, top: 4 });
      if (p.photo && photos.has(p.photo)) { const im = el('img', null, th); im.src = asset(`assets/photos/${p.photo}.jpg`); }
      else { const ec = catOf(l, e); th.style.background = '#D5DADD'; th.append(icon(ec.glyph, 24, 24, ec.color)); }
      const nm = el('div', 't b17', r, norm(e.name)); css(nm, { left: 88, top: 6, width: 260, overflow: 'hidden', textOverflow: 'ellipsis' });
      const srcs = el('div', 'abs', r); css(srcs, { left: 88, top: 32, display: 'flex', gap: '2px' });
      e.sources.forEach((s) => srcs.append(logo(s, 14)));
      const g = el('div', 't', r); css(g, { left: 88 + e.sources.length * 16 + 4, top: 31, fontSize: '12px', lineHeight: '15px', whiteSpace: 'pre', color: 'var(--label2)' });
      el('span', 'up', g, fmtPct(e.growth)); g.append(`  ·  ${e.type}`);
      r.append(glyph('chevron-right', 363.1, 20.2, 7.9, 13.5, '#666d75'));
      const s = el('div', 'sep', r); css(s, { left: 88, top: 59, width: 289 });
      onTap(r, () => goto(e.card));
    });
    const sm = el('div', 'wide tap', n); css(sm, { top: 787 - top });
    sm.append(icon('map-fill', 21, 19)); el('span', null, sm, 'Show on map');
    onTap(sm, () => goto(l.map));
    // swiped up, the sheet fills the screen (Figma 684:19468): the button stays at 787, the rows get the room
    L.listScroll = sc; L.listFoot = sm;
    return { node: n, top, kind: 'list', limits: [LIST_FULL, LIST_TOP] };
  }

  function mapContent(l) {
    const top = 690, n = layer(top), cat = l.synthetic ? { name: 'Trending' } : data.cat[l.cat];
    const exp = el('div', 'hit tap', n); css(exp, { left: 5, top: 0, width: 330, height: 90 });
    onTap(exp, () => goto(l.id));
    text(n, 'h1', l.title, 24, 714, top, l.synthetic ? { fontSize: '24px' } : null); // Figma 447:7313: "Places in Tribeca", 24 Bold
    const ts = icon('chart-line-uptrend-xyaxis', 16, 14, 'var(--blue)'); at(ts, 24, 752, top); ts.style.position = 'absolute'; n.append(ts);
    text(n, '', `${cat.name} · ${l.count} places`, 46, 748, top, { fontSize: '15px', color: 'var(--label2)' });
    if (l.synthetic) {
      // the link to the neighborhood's card, right-aligned to 378: "Why it's trending", or "About the neighborhood"
      // where the neighborhood is down (Lower East Side ↓12%). Above the title's tap area, under the ×.
      const nb = data.nbById[l.nb], up = nb.change >= 0;
      const lk = el('div', 'hit tap', n); at(lk, up ? 250 : 197, 739, top); css(lk, { width: up ? 136 : 189, height: 36 });
      const lt = el('div', 't', lk, up ? 'Why it’s trending' : 'About the neighborhood');
      css(lt, { right: '8px', top: '9px', fontSize: '15px', color: 'var(--blue)' });
      onTap(lk, () => goto(CONTEXT[l.nb]));
    }
    const x = el('div', 'circbtn tap', n); at(x, 338, 708, top); x.append(glyph('xmark', 10.7, 10.7, 18.7, 18.7, 'var(--ink)')); glass(x, 'control', { w: 40, h: 40, r: 20, onSheet: true });
    onTap(x, () => closeList(l));
    const sl = el('div', 'wide tap', n); css(sl, { top: 787 - top });
    sl.append(icon('list-bullet', 20, 15)); el('span', null, sl, 'Show list');
    onTap(sl, () => goto(l.id));
    // swipe the sheet up (or tap its handle) to open the list
    return { node: n, top, kind: 'sheet', limits: [226, 690], pull: l.id };
  }

  // v1.5: a neighborhood's card (Figma 327:23 Tribeca, 327:32 Lower East Side, 327:42 Midtown), opened from its All
  // map's link. Sheet at 387 (392 x 482, the glass sheet), Figma's positions in pt. × goes back to that map (state.via)
  // or, opened by goto(), to the neighborhood's home; the button opens its All list. The ↗ source line and the area
  // tile take no taps: no link leaves the twin, and the twin has no activity screen.
  function contextContent(nbId) {
    const top = 387, n = layer(top), nb = data.nbById[nbId], k = NB_CARD[nbId], all = data.allByNb[nbId];
    text(n, '', nb.name, 58, 414, top, { width: '286px', textAlign: 'center', fontSize: '24px', fontWeight: 700, color: 'var(--ink)' });
    const x = el('div', 'circbtn tap', n); at(x, 340, 408, top); x.append(glyph('xmark', 10.7, 10.7, 18.7, 18.7, '#17191c')); glass(x, 'control', { w: 40, h: 40, r: 20, onSheet: true });
    onTap(x, () => goto(state.via === all.id ? all.map : homeId()));
    text(n, '', 'Neighborhood · Manhattan', 32, 446, top, { width: '338px', textAlign: 'center', fontSize: '14px', color: 'var(--label2)' });
    // photo, then the area tile 8 pt to its right, out to x 380
    const ph = el('div', 'abs', n); at(ph, 22, 483, top);
    css(ph, { width: k.pw, height: 120, borderRadius: 17, backgroundColor: '#e3e6ea', backgroundSize: 'cover', backgroundPosition: 'center' });
    if (photos.has(k.photo)) ph.style.backgroundImage = `url("${asset(`assets/photos/${k.photo}.jpg`)}")`;
    const tl = el('div', 'abs', n), tx = 22 + k.pw + 8; at(tl, tx, 483, top); css(tl, { width: k.tw, height: 120, borderRadius: 17, background: 'var(--tile)' });
    const mk = tsMark(16, 16, 'var(--blue)'); css(mk, { left: 12, top: 13 }); tl.append(mk);
    const t = (s, x, y, o) => css(el('div', 't', tl, s), { left: x + 'px', top: y + 'px', ...o });
    t('Activity', 33, 12, { fontSize: '13px', fontWeight: 600, color: 'var(--label2)' });
    const cv = icon('chevron-right', 12, 12, '#666d75'); css(cv, { position: 'absolute', left: k.tw - 22, top: 14 }); tl.append(cv);
    t(fmtPct(nb.change), 12, 34, { fontSize: '28px', fontWeight: 700, letterSpacing: '-.4px', color: nb.change >= 0 ? 'var(--green)' : 'var(--red)' });
    t('this week', 12, 68, { fontSize: '13px', color: 'var(--label2)' });
    k.logos.forEach((s, i) => { const g = logo(s, 20); css(g, { position: 'absolute', left: 12 + 24 * i, top: 90 }); tl.append(g); });
    // about
    text(n, '', 'About the neighborhood', 24, 624, top, { fontSize: '20px', fontWeight: 700, color: 'var(--ink)' });
    text(n, '', k.about, 24, 657, top, { width: '354px', whiteSpace: 'normal', fontSize: '15px', lineHeight: '17.9px', color: 'var(--ink)' });
    text(n, '', k.source, 24, 731, top, { fontSize: '12px', fontWeight: 500, color: 'var(--blue)', whiteSpace: 'pre' });
    // Show trending places: the neighborhood's All list
    const b = el('div', 'btn primary tap', n); at(b, 22, 780, top); css(b, { width: 358 });
    b.append(icon('list-bullet', 22, 22)); el('span', null, b, 'Show trending places');
    onTap(b, () => goto(all.id));
    return { node: n, top, kind: 'sheet' };
  }

  function cardContent(l, e, via) {
    const rc = cardsDb && cardsDb.cards[e.card];
    if (rc) return ratedCardContent(l, e, via, rc);
    L.cardCol = L.cardExp = null; toolbarGlyphs(false);
    // v1.4: the sheet is 20 pt taller than v1.3's (515): its header moves up and the hours line takes the subtitle's
    // old place (Figma 509:12166), so everything from the rank down stays where it was on screen
    const top = 495, n = layer(top), cat = catOf(l, e), p = data.placeById[e.place];
    const share = el('div', 'circbtn tap', n); at(share, 19, 517, top); share.append(glyph('square-and-arrow-up', 12.7, 10.7, 14.7, 18.7, '#17191c')); glass(share, 'control', { w: 40, h: 40, r: 20, onSheet: true });
    onTap(share, () => {}); // pressed state only (no action in Figma)
    const x = el('div', 'circbtn tap', n); at(x, 341, 517, top); x.append(glyph('xmark', 10.7, 10.7, 18.7, 18.7, '#17191c')); glass(x, 'control', { w: 40, h: 40, r: 20, onSheet: true });
    onTap(x, () => goto((via || l).map));
    // Figma shrinks a long title until it is about 264 pt wide (25 pt bold, -0.7 tracking, 112% line height)
    const fs = fitTitle(norm(e.name)), lh = fs * 1.12;
    text(n, 'title25', norm(e.name), 66, 519 + (28 - lh) / 2, top, { width: '270px', fontSize: `${fs.toFixed(2)}px`, lineHeight: `${lh.toFixed(2)}px`, overflow: 'hidden', textOverflow: 'ellipsis' });
    text(n, 'sub14', e.subtitle, 45, 555, top, { width: '312px' });
    const hs = text(n, 'sub14 hours', undefined, 45, 575, top, { width: '312px' }); // "Open · Closes 1 AM"
    el('span', p.hours.state === 'open' ? 'up' : 'down', hs, p.hours.status[0]); hs.append(p.hours.status[1]);
    // rating (verified) or Turnside rank
    const rk = el('div', 'abs tap', n); at(rk, 28, 600, top); css(rk, { display: 'flex', alignItems: 'center', gap: '6px', height: 32, width: 346 });
    if (p.rating) {
      el('span', null, rk, p.rating.value.toFixed(1)).style.cssText = 'font-size:16px;font-weight:700';
      const stars = el('span', 'stars', rk); stars.textContent = '★★★★★'.slice(0, Math.round(p.rating.value)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(p.rating.value));
      el('span', 's13', rk, `${p.rating.reviews.toLocaleString('en-US')} reviews · ${p.rating.source}`);
      rk.append(icon('arrow-up-right', 10, 9, 'var(--label2)'));
    } else {
      el('span', null, rk, `#${e.rank}`).style.cssText = 'font-size:16px;font-weight:700';
      rk.append(icon('chart-line-uptrend-xyaxis', 16, 14, 'var(--blue)'));
      el('span', 's13', rk, `on ${l.title}`);
    }
    onTap(rk, () => goto(l.id));
    const dir = el('div', 'btn primary tap', n); at(dir, 22, 649, top); css(dir, { width: 174 });
    dir.append(icon('location-fill', 20)); el('span', null, dir, 'Directions');
    const web = el('div', 'btn secondary tap', n); at(web, 205, 649, top); css(web, { width: 174 });
    web.append(icon('globe', 20)); el('span', null, web, 'Website');
    // cover or photo
    const cv = el('div', 'cover', n); at(cv, 22, 713, top); css(cv, { width: 180, height: 120 });
    cv.style.background = cat.color;
    const g = icon(cat.glyph, 28); css(g, { position: 'absolute', left: 14, top: 14 }); cv.append(g);
    el('div', 'addr', cv, p.address);
    // Turnside tile
    const tl = el('div', 'ttile', n); at(tl, 210, 713, top); css(tl, { width: 170, height: 120 });
    const ts = icon('chart-line-uptrend-xyaxis', 16, 14, 'var(--blue)'); css(ts, { position: 'absolute', left: 12, top: 13 }); tl.append(ts);
    el('div', 'lbl', tl, 'Trending');
    el('div', 'big', tl, fmtPct(e.growth));
    el('div', 'wk', tl, 'this week');
    const lg = el('div', 'logos', tl); e.sources.forEach((s) => lg.append(logo(s, 20)));
    // below the fold: Details (shows as the card expands)
    const det = el('div', 'abs', n); css(det, { left: 0, top: 362, width: 402 }); L.cardDetails = det;
    text(det, 'h2', 'Details', 28, 0, 0, { fontSize: '20px', fontWeight: 700 });
    const bx = el('div', 'details', det); css(bx, { top: 36, height: 148 });
    text(bx, 's13', 'Address', 16, 12, 0); // Figma 548:16220: 12, 30 and 50 pt into the box
    text(bx, '', p.address, 16, 30, 0, { fontSize: '16px' });
    text(bx, '', p.city, 16, 50, 0, { fontSize: '16px' });
    const sp = el('div', 'sep', bx); css(sp, { left: 16, top: 82, width: 342, background: 'var(--label2)', transform: 'none' }); // Figma: a solid 1 pt line
    text(bx, 's13', 'Trending on', 16, 94, 0);
    text(bx, '', e.sources.map((s) => SRC_NAME[s]).join(' and '), 16, 112, 0, { fontSize: '16px' });
    return { node: n, top, kind: 'card', limits: [226, top] };
  }

  // Figma's rated cards (sheet at 415 since v1.4: rating, hours, photo or address, the Turnside tile, More place information) and
  // their expanded cards (title on the sheet, the rest in a scroll view): drawn from assets/cards.json. Collapsed
  // and expanded are two layouts, so dragging the sheet crossfades them (frame(): L.cardCol, L.cardExp).
  // the expanded card's action pill: Figma draws its symbols larger on ranked cards than on rated ones (ink boxes
  // measured on 548:16220 and 548:15668, relative to the pill)
  function toolbarGlyphs(rated) {
    if (L.toolbar.dataset.kind === (rated ? 'rated' : 'ranked')) return;
    L.toolbar.dataset.kind = rated ? 'rated' : 'ranked';
    for (const n of [...L.toolbar.querySelectorAll('.ic')]) n.remove();
    const g = rated ? [[21, 13, 20, 20], [64.7, 13.7, 14.7, 18.7], [110.7, 21.3, 19.7, 4.3]] : [[21, 13, 22, 22], [65.3, 14, 17.3, 22], [111, 22.7, 22, 4.7]];
    ['plus', 'square-and-arrow-up', 'ellipsis'].forEach((nm, i) => L.toolbar.append(glyph(nm, ...g[i], '#17191c')));
  }
  let fitCtx = null;
  function fitTitle(t) {
    fitCtx = fitCtx || document.createElement('canvas').getContext('2d');
    fitCtx.font = `700 25px ${getComputedStyle(root).fontFamily}`;
    const gaps = 0.7 * Math.max(0, [...t].length - 1), w = fitCtx.measureText(t).width - gaps;
    return w <= 264 ? 25 : (25 * (264 + gaps)) / (w + gaps);
  }
  function ratedCardContent(l, e, via, rc) {
    toolbarGlyphs(true);
    const top = rc.top, lo = 226, n = layer(top);
    const share = el('div', 'circbtn tap', n); at(share, 19, top + 22, top); share.append(glyph('square-and-arrow-up', 12.7, 10.7, 14.7, 18.7, '#17191c')); glass(share, 'control', { w: 40, h: 40, r: 20, onSheet: true });
    onTap(share, () => {}); // Figma: the place-actions sheet (not in the twin): pressed state only
    const x = el('div', 'circbtn tap', n); at(x, 341, top + 22, top); x.append(glyph('xmark', 10.7, 10.7, 18.7, 18.7, '#17191c')); glass(x, 'control', { w: 40, h: 40, r: 20, onSheet: true });
    onTap(x, () => goto((via || l).map));
    const act = (name) => {
      if (/^(See more place information|Swipe up for normal place information|Expand place sheet)$/.test(name)) return () => setExpanded(true, 0);
      if (/^Collapse to place preview$/.test(name)) return () => setExpanded(false, 0);
      return () => {}; // Figma opens a web page, the place-actions sheet or "Why …?" (not in the twin): pressed state only
    };
    const col = el('div', 'abs', n); css(col, { left: 0, top: 0, width: 402, height: 874 - top });
    drawPrims(col, rc.col, act);
    let xp = null;
    if (rc.exp) {
      xp = el('div', 'abs', n); css(xp, { left: 0, top: 0, width: 402, height: 874 - lo, opacity: 0, pointerEvents: 'none' });
      drawPrims(xp, rc.exp.head, act);
      const [vx, vy, vw, vh] = rc.exp.view;
      const sv = el('div', 'scroll cardbody', xp); css(sv, { left: vx, top: vy, width: vw, height: vh });
      const inner = el('div', null, sv); css(inner, { position: 'relative', width: vw, height: rc.exp.contentH });
      drawPrims(inner, rc.exp.body, act, -vx);
      L.cardBody = sv;
    }
    n.append(share, x); // above the full-size layouts, which would otherwise take their taps
    L.cardCol = col; L.cardExp = xp; L.cardDetails = null;
    return { node: n, top, kind: 'card', limits: [lo, top] };
  }
  const TINT = { ink: '#17191c', blue: '#0068cc', gray: '#666d75', white: '#ffffff' };
  const WEIGHT = { Regular: 400, Medium: 500, Semibold: 600, Bold: 700 };
  const fillCss = (f) => { const m = /^#(\w{6})(?:@([\d.]+))?$/.exec(f || ''); if (!m) return 'transparent'; const v = parseInt(m[1], 16); return m[2] ? `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${m[2]})` : '#' + m[1]; };
  function textStyle(node, i) {
    const st = cardsDb.styles[i]; if (!st) return;
    const [size, w, color, ls, lh] = st;
    css(node, { fontSize: size + 'px', fontWeight: WEIGHT[w] || 400, color, letterSpacing: typeof ls === 'number' ? ls + 'px' : '0px',
      lineHeight: /%$/.test(lh) ? (parseFloat(lh) / 100).toFixed(3) : 'normal', whiteSpace: 'pre' });
  }
  // primitives from tools/build_cards.py, in paint order. A tap target takes in the shapes drawn inside it, so
  // pressing it dims the whole button or tile, as the twin's own buttons do.
  function drawPrims(parent, ps, act, dx = 0) {
    const made = [];
    const put = (node, x, y, w, h) => { css(node, { position: 'absolute', left: x + dx, top: y, width: w, height: h }); parent.append(node); made.push({ node, x: x + dx, y, w, h }); return node; };
    for (const p of ps) {
      const [k, x, y, w, h] = p;
      if (k === 'r') { const d = el('div'); css(d, { background: fillCss(p[5]), borderRadius: (p[6] || 0) + 'px' }); put(d, x, y, w, h); }
      else if (k === 'img') {
        const d = el('div'); css(d, { borderRadius: (p[6] || 0) + 'px', backgroundColor: '#e3e6ea', backgroundSize: 'cover', backgroundPosition: 'center' });
        if (photos.has(p[5])) d.style.backgroundImage = `url("${asset(`assets/photos/${p[5]}.jpg`)}")`;
        put(d, x, y, w, h);
      } else if (k === 't') {
        // p[5]: a style, or [[run, style], ...] when the text mixes styles (the hours line: "Open" green, the rest grey)
        const runs = Array.isArray(p[5]) ? p[5] : null, d = el('div', null, null, runs ? undefined : p[6]);
        textStyle(d, runs ? runs[runs.length - 1][1] : p[5]);
        if (runs) for (const [s, i] of runs) textStyle(el('span', null, d, s), i);
        d.style.textAlign = { C: 'center', R: 'right', J: 'justify' }[p[7]] || 'left'; put(d, x, y, w, h);
      }
      else if (k === 'star') {
        const d = el('div'); css(d, { overflow: 'hidden' });
        const s = el('div', null, d, '★'); textStyle(s, p[5]); css(s, { position: 'absolute', left: 0, top: 0, width: w, height: h });
        put(d, x, y, w * (p[6] < 1 ? p[6] : 1), h);
      } else if (k === 'ic') put(icon(p[5], w, h, TINT[p[6]] || TINT.ink), x, y, w, h);
      else if (k === 'logo') put(logo(p[5], w), x, y, w, h);
      else if (k === 'sep') { const d = el('div'); css(d, { background: fillCss(p[4]) }); put(d, x, y, p[3], 1); }
      else if (k === 'hit') {
        const t = el('div', 'tap'); const X = x + dx;
        // the shapes inside it move into it; its corners follow the shape it covers
        const inside = made.filter((m) => m.x >= X - 1 && m.y >= y - 1 && m.x + m.w <= X + w + 1 && m.y + m.h <= y + h + 1.5);
        const back = inside.find((m) => Math.abs(m.x - X) < 1 && Math.abs(m.y - y) < 1 && Math.abs(m.w - w) < 1 && Math.abs(m.h - h) < 1);
        css(t, { borderRadius: (p[6] || (back ? parseFloat(back.node.style.borderRadius) || 0 : 0)) + 'px' });
        put(t, x, y, w, h);
        for (const m of inside) { t.append(m.node); css(m.node, { left: m.x - X, top: m.y - y }); made.splice(made.indexOf(m), 1); }
        onTap(t, act(p[5]));
      }
    }
  }

  // =====================================================================
  // pose, pins and neighborhood labels
  // =====================================================================
  function homePose(nbId) {
    const h = HOME_POSE[nbId], nb = data.nbById[nbId];
    if (!h) return { lat: nb.center[0], lng: nb.center[1], zoom: 14.5, pitch: state.perspective === '3d' ? 45 : 0, heading: 0 };
    return { ...h, pitch: state.perspective === '3d' ? 45 : 0 };
  }
  // point in polygon (screen points {x, y})
  function inside(poly, p) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j]; // every edge counts, on screen or not (skipping one breaks the parity)
      if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  function cardScreenPose(l, e, p) {
    const [la, ln] = llOf(l, e.place); // where that list's map draws the place (an All map: Figma's tip)
    const mp = l.mapPose;
    // a rated card: its marker where Figma draws it, and the map stays put as the card expands (as in Figma)
    const rc = cardsDb && cardsDb.cards[e.card];
    if (rc && rc.pin) return geo.poseFor(la, ln, mp.zoom, rc.pin[0], rc.pin[1]);
    // a ranked card: the selected marker's tip where Figma draws it on the card and on its expanded card
    // (the list's map unmoved, the tip at most 442 pt down; expanded, the tip at 202 pt, 152 pt near the left edge)
    const rk = !l.synthetic && cardsDb && cardsDb.ranked && cardsDb.ranked[e.card];
    if (rk) return geo.poseFor(la, ln, mp.zoom, lerp(rk.pin[0], rk.expPin[0], p), lerp(rk.pin[1], rk.expPin[1], p));
    const at = geo.projector2D(mp)(la, ln);
    const yc = Math.min(at.y, 442);
    const ye = at.x < 90 ? 152 : 202;
    return geo.poseFor(la, ln, mp.zoom, at.x, lerp(yc, ye, p));
  }
  function poseOf(sc) {
    switch (sc.kind) {
      case 'home': return sc.overview ? { ...OVERVIEW_POSE } : homePose(state.nb);
      case 'search': case 'results': return { ...homePose(state.nb), pitch: 0 };
      case 'list': case 'map': return { ...sc.list.mapPose };
      case 'card': return cardScreenPose(sc.via || sc.list, sc.entry, sc.expanded ? 1 : 0);
      case 'context': return { ...sc.list.mapPose }; // its All map's camera, no pins
      case 'intro': return homePose(sc.nb);
    }
  }
  function setPose(p, instant) {
    const r = { response: 1.05, damping: 1 };
    if (instant) { S.lat.set(p.lat); S.lng.set(p.lng); S.zoom.set(p.zoom); S.pitch.set(p.pitch || 0); S.heading.set(p.heading || 0); L.mapDirty = true; }
    else { S.lat.to(p.lat, r); S.lng.to(p.lng, r); S.zoom.to(p.zoom, r); S.pitch.to(p.pitch || 0, r); S.heading.to(p.heading || 0, r); }
  }
  function getPose() {
    const p = { lat: S.lat.value, lng: S.lng.value, zoom: S.zoom.value, pitch: S.pitch.value, heading: S.heading.value };
    const m = geo.toScene(p.lat, p.lng);
    return { ...p, x: m.x, y: m.y };
  }

  // Turnside activity on the offline map: the screen's neighborhoods tinted blue by their number, as in Figma
  // (sampled: Tribeca ↑80% about 45% blue, Midtown ↑38% about 20%, Lower East Side ↓12% a faint wash)
  function districtTints() {
    if (districts && state.kind === 'context') { // a neighborhood's card: its own area (Figma 327:23)
      const d = districts[state.nb], v = data.nbById[state.nb].change; if (!d) return null;
      const a = clamp(0.07 + 0.0045 * Math.max(v, 0), 0.07, 0.5);
      return [{ rings: d.rings, fill: `rgba(10,132,255,${a.toFixed(3)})`, stroke: `rgba(0,110,235,${Math.min(a + 0.3, 0.8).toFixed(3)})` }];
    }
    if (!districts || state.kind !== 'home' || !state.turnside) return null;
    return nbLabels.map((lb) => {
      const d = districts[lb.nb.id]; if (!d) return null;
      const a = clamp(0.07 + 0.0045 * Math.max(lb.value || 0, 0), 0.07, 0.5);
      return { rings: d.rings, fill: `rgba(10,132,255,${a.toFixed(3)})`, stroke: `rgba(0,110,235,${Math.min(a + 0.3, 0.8).toFixed(3)})` };
    }).filter(Boolean);
  }
  function pinsOf(sc) {
    if (sc.kind !== 'map' && sc.kind !== 'card') return [];
    const l = sc.via || sc.list;
    // Figma's rated cards show only their own place (each is its own Apple Maps view); ranked cards keep the list's pins
    const only = sc.kind === 'card' && !sc.via && cardsDb && cardsDb.cards[sc.entry.card] ? sc.entry.place : null;
    // an All map pins only the places Figma pins there (entry.at), plus a card's own place
    const sel = (e) => sc.kind === 'card' && e.place === sc.entry.place;
    return l.entries.filter((e) => (!only || e.place === only) && (!l.synthetic || e.at || sel(e)))
      .map((e) => ({ e, p: data.placeById[e.place], ll: llOf(l, e.place), cat: catOf(l, e), selected: sel(e), list: l }));
  }
  function labelsOf(sc) {
    if (sc.kind !== 'home' || !state.turnside) return [];
    const nbs = sc.overview ? data.neighborhoods : [data.nbById[state.nb]];
    // Figma's Large label on a neighborhood's own map (Midtown 327:37-40, Tribeca 327:21, LES 327:29/30), Small on
    // the overviews and on Tribeca's 3D view (327:22)
    const large = !sc.overview && !(state.nb === 'tribeca' && state.perspective === '3d');
    return nbs.map((nb) => ({ nb, large, value: sc.overview ? nb.byCat[sc.category] : nb.change, at: (LABEL_AT[nb.id] || {})[sc.overview ? 'overview' : 'home'] || nb.center }));
  }

  // Figma's markers (473:8656 normal, 509:12172 selected = normal x 1/0.7): a balloon with a pinched neck, white
  // 1.82 / 2.6 stroke, clipped to the frame (which flattens the spike at the tip), no shadow. The category glyph is
  // Figma's 16-unit vector at its own offset (0.83 / 1.0 right of the axis). See ../spec/SPEC.md.
  // Figma draws one Turnside pin's glyph in another box: Bubby's on Tribeca Food (489:11156) uses Apple's own marker
  // glyph box, 14.7 pt with the ink centred on the axis (measured in the export: -0.17 pt from the fill's centre, its
  // top 5.0 below the fill's top), not the components' 15.04 box 0.83 pt right of the axis
  const GLYPH_AT = { 'tribeca-food/bubbys': 'translate(5.95 5.5) scale(0.919)' };
  function markerSVG(color, big, glyph, at) {
    const d = big ? 'M19 46C16 39 13 37 9 34C-6 23 1 2 19 2C37 2 44 23 29 34C25 36.6667 21.6667 40.6667 19 46Z'
      : 'M13.3001 32.2004C11.2001 27.3004 9.10011 25.9004 6.30011 23.8004C-4.19989 16.1004 0.700113 1.40039 13.3001 1.40039C25.9001 1.40039 30.8001 16.1004 20.3001 23.8004C17.5001 25.6671 15.1668 28.4671 13.3001 32.2004Z';
    const w = big ? 38 : 26.6, h = big ? 48 : 33.6, gd = GLYPH16[glyph];
    const g = gd ? `<path transform="${big ? 'translate(9.5 8.5) scale(1.3125)' : at || 'translate(6.61 5.91) scale(0.94)'}" d="${gd}" fill="#fff"/>` : '';
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;overflow:hidden"><path d="${d}" fill="${color}" stroke="#fff" stroke-width="${big ? 2.6 : 1.82}" stroke-miterlimit="4"/>${g}</svg>`;
  }
  function buildPins(instant) {
    // the pin layer was faded (an expanded rated card): carry that onto the pins, so those leaving fade out from
    // where they are and those staying fade back in, rather than the whole layer jumping back to full
    const lay = L.pins.style.opacity === '' ? 1 : clamp(+L.pins.style.opacity, 0, 1);
    if (lay < 0.999) {
      for (const nd of L.pins.children) { const o = nd.style.opacity === '' ? 1 : clamp(+nd.style.opacity, 0, 1); nd.style.opacity = String(+(o * lay).toFixed(4)); }
      L.pins.style.opacity = ''; L.pins.classList.remove('nohit');
    }
    const synthetic = pinsModel.length > 0 && pinsModel[0].list.synthetic;
    // a pin the next screen draws the same way (place, size, colour, label, side, card) stays put rather than
    // fading out and back in (card → its map, map → card, card → its All map); a pin still fading out comes back
    const pk = (m) => [m.e.place, m.selected ? 1 : 0, m.cat.color, m.e.label, m.e.growth, m.e.labelSide, m.e.labelAt ? m.e.labelAt.join(',') : '', m.e.valueOnly ? 1 : 0, m.e.card, synthetic ? 1 : 0, m.ll.join(',')].join('|');
    const keep = new Map();
    for (const nd of L.pins.children) if (nd._pin && !keep.has(nd._pin.key)) keep.set(nd._pin.key, nd);
    const reused = new Set();
    for (const m of pinsModel) { const nd = keep.get(pk(m)); if (nd && !reused.has(nd)) { m.reuse = nd; reused.add(nd); } else m.reuse = null; }
    // Apple's own names on an All map (the map prints them under the pins; the twin draws them): the same name on
    // the next screen (map <-> a card from it) stays
    const anNext = new Map();
    for (const m of pinsModel) if (synthetic && m.e.appleName && !m.selected) anNext.set(m.list.id + '|' + m.e.place, m);
    for (const nd of L.pins.children) if (nd._an && anNext.has(nd._an) && !anNext.get(nd._an).anNode) { anNext.get(nd._an).anNode = nd; reused.add(nd); }
    // a place (or neighborhood) that is drawn again but differently (selected <-> normal, another label) cross-fades:
    // the new one comes in at once and quickly while the old one goes slower, so that spot is never empty (the
    // usual fade out, then in 0.12 s later, leaves ~150 ms with nothing there)
    const placesNext = new Set(pinsModel.filter((m) => !m.reuse).map((m) => m.e.place));
    const nbAt = new Map(nbLabels.map((lb) => [lb.nb.id, lb.at]));
    const sameAt = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7; // a label that moves (home <-> overview) fades out and in
    // a label's cross-fade is decided by its most visible leaving copy: a copy still waiting to fade in at the new
    // spot must not start one while the copy at the old spot is still showing
    const opOf = (nd) => (nd.style.visibility === 'hidden' ? 0 : nd.style.opacity === '' ? 1 : clamp(+nd.style.opacity, 0, 1));
    const bestNb = new Map();
    for (const nd of L.pins.children) if (nd._nb && !reused.has(nd)) { const k = bestNb.get(nd._nb); if (!k || opOf(nd) > opOf(k)) bestNb.set(nd._nb, nd); }
    const succ = new Set(), fromDx = new Map();
    for (const nd of [...L.pins.children]) {
      if (reused.has(nd)) continue;
      const again = nd._pin ? placesNext.has(nd._pin.place) : nd._nb ? bestNb.get(nd._nb) === nd && sameAt(nbAt.get(nd._nb), nd._ll) : false;
      if (again) succ.add(nd._pin ? 'p:' + nd._pin.place : 'n:' + nd._nb);
      // where its successor starts (nudges differ where declutter ran): the most visible leaving copy of that place
      if (again && nd._pin && !(fromDx.has(nd._pin.place) && fromDx.get(nd._pin.place)[1] >= opOf(nd))) fromDx.set(nd._pin.place, [nd._dx || 0, opOf(nd)]);
      fadeOut(nd, again ? 0.3 : 0.2, instant);
    }
    // new pins take taps once they are mostly visible
    const appear = (d, cross) => { if (instant) return; d.style.opacity = 0; d.style.pointerEvents = 'none'; fades.push({ node: d, spring: new Spring(0, { response: cross ? 0.2 : 0.3, damping: 1 }).to(1), delay: cross ? 0 : 0.12, taps: true }); };
    for (const m of pinsModel) {
      const big = m.selected;
      const w = big ? 38 : 26.6, h = big ? 48 : 33.6; // Figma's marker frames
      m.w = w; m.h = h;
      // an All map: the higher-ranked pin draws on top (Figma's list order)
      m.z = big ? 1000 : synthetic ? 1 + pinsModel.length - pinsModel.indexOf(m) : 1;
      if (m.reuse) {
        const d = m.reuse, k = d._pin;
        Object.assign(m, { node: d, lab: k.lab, below: k.below, labW: 0, labH: k.labH, hx: k.hx, hy: k.hy, labAt: k.labAt || null, labSide: k.labSide });
        // still fading out (it left a screen ago) or dimmed: back in from where it is, taps once mostly visible
        const out = fades.findIndex((f) => f.node === d && f.remove);
        if (out >= 0) fades.splice(out, 1);
        if (!fades.some((f) => f.node === d)) {
          const o = d.style.opacity === '' ? 1 : clamp(+d.style.opacity, 0, 1);
          if (instant || o >= 0.999) { d.style.opacity = ''; d.style.pointerEvents = ''; }
          else { d.style.pointerEvents = 'none'; fades.push({ node: d, spring: new Spring(o, { response: 0.3, damping: 1 }).to(1), taps: true }); }
        }
        continue;
      }
      const d = el('div', 'pin', L.pins);
      const mk = el('div', 'mk', d); css(mk, { left: -w / 2, top: -h, width: w, height: h });
      mk.innerHTML = markerSVG(m.cat.color, big, m.cat.glyph, synthetic ? null : GLYPH_AT[m.list.slug + '/' + m.e.place]);
      // taps: exactly the drawn marker, outline included (.hbm clips its frame to Figma's outline; the selected marker
      // is the same shape x 1/0.7, so the one polygon in % fits both)
      const hb = el('div', 'hb hbm', d); css(hb, { left: -w / 2, top: -h, width: w, height: h });
      if (!GLYPH16[m.cat.glyph]) { const g = icon(m.cat.glyph, big ? 20 : 14); css(g, { position: 'absolute', left: (w - (big ? 20 : 14)) / 2, top: big ? 9 : 6.5, color: '#fff' }); mk.append(g); }
      if (!big) {
        // Figma's place for the label (labelAt: offset from the tip, by its left or right edge or centre): every
        // category map and All map. A label without one sits centred under or over the pin (Figma: 2.4 below the
        // tip, 2 above the marker) and declutter places it. On an All map a pin Figma draws bare has no label, and
        // a value-only label is the growth line alone (Apple's map prints the name: appleName). Sized to its text
        // (a wider box would take taps meant for a neighbour). Two lines are 31 pt (14 + 17), the value alone 17.
        const at = m.e.labelAt || null, bare = synthetic && !at, vo = synthetic && !!m.e.valueOnly;
        const below = m.e.labelSide !== 'above';
        m.labAt = at; m.labH = vo ? 17 : 31;
        if (!bare) {
          const lab = el('div', 'lab', d);
          if (at) css(lab, { left: at[0], top: at[1], minWidth: at[3] || 0, transform: at[2] === 'right' ? 'translateX(-100%)' : at[2] === 'center' ? 'translateX(-50%)' : 'none', textAlign: at[2] });
          else css(lab, { left: 0, top: below ? 2.4 : -h - 2 - m.labH, transform: 'translateX(-50%)' });
          if (!vo) el('div', 'n', lab, norm(m.e.label));
          el('div', 'g' + (m.e.growth < 0 ? ' down' : ''), lab, fmtPct(m.e.growth));
          m.lab = lab;
        } else m.lab = null;
        m.below = below; m.labW = 0;
        // the marker's tip, and the 2 pt between marker and label, take taps too: Figma's target runs from
        // marker to label without a gap. Only the marker's middle 60% (a wider box would cover a neighbour on
        // the busy maps); placePins shapes them from where the label sits (m.labSide)
        m.hx = el('div', 'hb', d); m.hy = el('div', 'hb', d);
        m.labSide = bare ? 'none' : !at ? (below ? 'below' : 'above') : at[1] >= 0 ? 'below' : at[1] + m.labH <= -h ? 'above' : 'side';
        for (const k of [m.hx, m.hy]) css(k, { borderRadius: 0, display: 'none' });
      }
      onTap(d, () => goto(m.e.card));
      m.node = d;
      d._ll = m.ll.slice();
      d._pin = { key: pk(m), place: m.e.place, lab: m.lab || null, below: m.below, labH: m.labH, hx: m.hx || null, hy: m.hy || null, labAt: m.labAt || null, labSide: m.labSide };
      if (fromDx.has(m.e.place) && !instant) d._fromDx = fromDx.get(m.e.place)[0];
      appear(d, succ.has('p:' + m.e.place));
    }
    for (const m of pinsModel) L.pins.append(m.node); // stack in list order, kept pins included (same z: DOM order decides)
    // Apple's names: Semibold 12 ink with the labels' halo, centred in the box Figma's map image prints them in,
    // under every pin (z 0), no taps; they ride the map like the pins
    apNodes = [];
    for (const [key, m] of anNext) {
      let d = m.anNode;
      if (d) {
        const out = fades.findIndex((f) => f.node === d && f.remove); if (out >= 0) fades.splice(out, 1);
        if (!fades.some((f) => f.node === d)) {
          const o = d.style.opacity === '' ? 1 : clamp(+d.style.opacity, 0, 1);
          if (instant || o >= 0.999) d.style.opacity = ''; else fades.push({ node: d, spring: new Spring(o, { response: 0.3, damping: 1 }).to(1) });
        }
      } else {
        const [bx, by, bw, bh] = m.e.appleName.box;
        d = el('div', 'apname', L.pins); css(d, { width: bw, height: bh }); if (m.e.appleName.color) d.style.color = m.e.appleName.color;
        d._an = key; d._ll = m.ll.slice(); d._off = [bx, by];
        for (const t of m.e.appleName.lines) el('div', null, d, t);
        // Apple's map type is smaller than the twin's 12 pt: a name wider than Figma's box (or over 2 pt taller) is set smaller to fit it
        // (Midtown's "The Museum of" and "St. Patrick's"), measured in the font the machine has; a hidden layer measures 0 and keeps 12
        const nw = Math.max(0, ...[...d.children].map((c) => c.offsetWidth)), nh = 14 * d.children.length, fit = nw > 0 ? Math.min(1, (bw - 1) / nw, nh > bh + 2 ? bh / nh : 1) : 1;
        if (fit < 1) css(d, { fontSize: (12 * fit).toFixed(2) + 'px', lineHeight: (14 * fit).toFixed(2) + 'px' });
        if (!instant) { d.style.opacity = 0; fades.push({ node: d, spring: new Spring(0, { response: 0.3, damping: 1 }).to(1), delay: 0.12 }); }
      }
      L.pins.insertBefore(d, L.pins.firstChild);
      m.anNode = null; apNodes.push(d);
    }
    for (const lb of nbLabels) {
      const d = el('div', 'nblab' + (lb.large ? ' lg' : ''), L.pins);
      if (opts.nbNames) el('div', 'n', d, lb.nb.name.replace(/^(\S+) (\S+ \S+)$/, '$1\n$2')); // Figma: "LOWER / EAST SIDE"
      const v = el('div', 'v ' + (lb.value >= 0 ? 'up' : 'down'), d, fmtPct(lb.value));
      lb.node = d; d._nb = lb.nb.id; d._ll = lb.at; // taps: the map's handler (build) hit-tests the label box
      const cross = succ.has('n:' + lb.nb.id);
      if (!instant) { d.style.opacity = 0; fades.push({ node: d, spring: new Spring(0, { response: cross ? 0.2 : 0.3, damping: 1 }).to(1), delay: cross ? 0 : 0.12 }); }
    }
    // Figma's spots are final: declutter runs only on an All map, and only for a label without one (none since v1.5:
    // every All-map label has Figma's spot). Category maps never ran it (their label-only POI pins keep labelSide)
    layoutDue = synthetic && pinsModel.some((m) => m.lab && !m.labAt);
    stripsDue = true;
  }
  let apNodes = [];
  // Labels without Figma's spot can collide. Only an All map lays them out (none there since v1.5: every All-map label
  // has Figma's spot; a category map's label-only POI pins keep labelSide, as before). Laid
  // out once per screen against the pose the camera is heading to (so nothing flickers on the way):
  //  - markers that cover most of each other (places on the same block) move apart sideways, half each
  //    (the selected pin stays put), until each shows at least 80% of itself and takes its own taps;
  //  - the more trending place keeps its label; the other tries its other side, then right, then left,
  //    then a corner, else hides its label (the pin stays). Labels stay clear of the status bar, the
  //    weather pill, the map controls, Look Around and the sheet, and keep 4 pt from other pins where they can.
  let layoutDue = false, stripsDue = false, stripsOnSize = false;
  function declutter(proj) {
    const ms = pinsModel.filter((m) => m.node);
    for (const m of ms) { m.t = proj(m.ll[0], m.ll[1]); m.dx = 0; }
    const vis = ms.filter((m) => m.t.visible !== false);
    // marker boxes as drawn (Figma's outline, stroke included, reaches the frame's sides and starts 0.5 below its
    // top; its neck, the last 3 pt, is left out)
    const mbox = (m) => [m.t.x + m.dx - m.w / 2 + 0.3, m.t.y - m.h + 0.5, m.t.x + m.dx + m.w / 2 - 0.3, m.t.y - 3];
    for (let it = 0; it < 4; it++) {
      let moved = false;
      for (let i = 0; i < vis.length; i++) {
        for (let j = i + 1; j < vis.length; j++) {
          const a = vis[i], b = vis[j], A = mbox(a), B = mbox(b);
          const ox = Math.min(A[2], B[2]) - Math.max(A[0], B[0]), oy = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
          if (ox <= 0 || oy <= 0) continue;
          const area = Math.min((A[2] - A[0]) * (A[3] - A[1]), (B[2] - B[0]) * (B[3] - B[1]));
          if (ox * oy <= 0.2 * area + 0.01) continue;
          const need = ox - (0.2 * area) / oy + 0.25;
          const d = (a.t.x + a.dx) - (b.t.x + b.dx), sg = Math.abs(d) > 0.25 ? Math.sign(d) : a.z > b.z ? -1 : 1;
          const wa = a.selected ? 0 : b.selected ? 1 : 0.5;
          a.dx += sg * need * wa; b.dx -= sg * need * (1 - wa); moved = true;
        }
      }
      if (!moved) break;
    }
    // labels may touch a neighbour's white rim (inset 1.7 pt: the rim is 1.5-1.8 pt wide), not its colour
    const marks = vis.map((m) => { const k = mbox(m); return [k[0] + 1.7, k[1] + 0.5, k[2] - 1.7, k[3]]; }), boxes = []; // placed labels
    const sheetTop = refTop || 690;
    const chrome = [[20, 63, 88, 112], [20, sheetTop - 62, 66, sheetTop - 16]]; // weather, Look Around
    if (state.kind !== 'list') chrome.push([336, 63, 382, 241]); // map controls
    const over = (b, k) => !(b[2] <= k[0] || b[0] >= k[2] || b[3] <= k[1] || b[1] >= k[3]);
    // a label sits 3 pt from its own pin and, where it can, 4 pt from every other pin (so it reads as its own)
    const near = (k, d) => [k[0] - d, k[1] - d, k[2] + d, k[3] + d];
    const hit = (b, m, gap) => b[0] < 2 || b[2] > 400 || b[1] < 54 || b[3] > sheetTop - 4 || chrome.some((k) => over(b, k)) ||
      boxes.some((k) => over(b, k)) || vis.some((q, i) => over(b, q === m || !gap ? marks[i] : near(marks[i], gap)));
    for (const m of vis.filter((x) => x.lab && !x.labAt).sort((a, b) => b.e.growth - a.e.growth)) {
      if (!m.labW) m.labW = m.lab.offsetWidth || Math.max(40, norm(m.e.label).length * 7.4 + 8);
      // Figma's offsets: 2.4 below the tip, 2 above the marker, 2.4 right / 2.0 left of it, side labels 3 below its top
      // the label's height: 31 (name 14 + growth 17), 17 for the value alone
      const x = m.t.x + m.dx, y = m.t.y, W = m.labW, H = m.labH || 31, gr = m.w / 2 + 2.4, gl = m.w / 2 + 2, st = -m.h + 3;
      const spots = {
        below: { b: [x - W / 2, y + 2.4, x + W / 2, y + 2.4 + H], css: { left: '0px', top: '2.4px', transform: 'translateX(-50%)', textAlign: 'center' } },
        above: { b: [x - W / 2, y - m.h - 2 - H, x + W / 2, y - m.h - 2], css: { left: '0px', top: (-m.h - 2 - H) + 'px', transform: 'translateX(-50%)', textAlign: 'center' } },
        right: { b: [x + gr, y + st, x + gr + W, y + st + H], css: { left: gr + 'px', top: st + 'px', transform: 'none', textAlign: 'left' } },
        left: { b: [x - gl - W, y + st, x - gl, y + st + H], css: { left: -gl + 'px', top: st + 'px', transform: 'translateX(-100%)', textAlign: 'right' } },
      };
      // then the label's near end at the pin, below or above
      for (const v of ['below', 'above']) {
        const t = v === 'below' ? 2.4 : -m.h - 2 - H, yb = y + t;
        spots[v + 'R'] = { b: [x - 4, yb, x - 4 + W, yb + H], css: { left: '-4px', top: t + 'px', transform: 'none', textAlign: 'left' } };
        spots[v + 'L'] = { b: [x + 4 - W, yb, x + 4, yb + H], css: { left: '4px', top: t + 'px', transform: 'translateX(-100%)', textAlign: 'right' } };
      }
      const v1 = m.below ? 'below' : 'above', v2 = m.below ? 'above' : 'below';
      const order = [v1, v2, 'right', 'left', v1 + 'R', v1 + 'L', v2 + 'R', v2 + 'L'];
      const pick = order.find((k) => !hit(spots[k].b, m, 4)) || order.find((k) => !hit(spots[k].b, m, 0));
      if (pick) { Object.assign(m.lab.style, spots[pick].css); boxes.push(spots[pick].b); }
      m.lab.style.visibility = pick ? '' : 'hidden';
      m.labSide = !pick ? 'none' : /^below/.test(pick) ? 'below' : /^above/.test(pick) ? 'above' : 'side';
      m.labBox = pick ? spots[pick].b : null;
    }
    stripsDue = true; // the tip strips follow the labels
  }
  // a neighborhood label is centred on its point as it was before v1.5; its change line grew (Heavy 15 on an 18 pt
  // line: +5 pt on the Small label, +2 on the Large), and grows downward, so the name stays where Figma has it
  const nbTransform = (q, large) => `translate(${q.x}px, ${q.y}px) translate(-50%, -50%) translateY(${large ? 1 : 2.5}px)`;
  function placePins() {
    const pose = getPose();
    const proj = projectorFn || geo.projector2D(pose);
    if (layoutDue) { layoutDue = false; const sc = resolve(state.screen); if (sc) declutter(geo.projector2D(poseOf(sc))); }
    if (stripsDue) { // the tip strips: never over another pin's marker or label (pins on the same block)
      stripsDue = false; const sc = resolve(state.screen);
      if (sc) {
        const pr = geo.projector2D(poseOf(sc)), at = pinsModel.filter((m) => m.node).map((m) => ({ m, q: pr(m.ll[0], m.ll[1]) }));
        const ov = (r, k) => Math.min(r[2], k[2]) - Math.max(r[0], k[0]) > 0 && Math.min(r[3], k[3]) - Math.max(r[1], k[1]) > 0;
        // each label's box: where declutter put it, else Figma's side (centred under or over its pin)
        const labOf = (b) => {
          const m = b.m; if (!m.lab || m.labSide === 'none' || m.lab.style.visibility === 'hidden') return null;
          if (m.labBox) return m.labBox;
          const W = m.labW || (m.labW = m.lab.offsetWidth), X = b.q.x + (m.dx || 0);
          if (!W && !root.offsetWidth) stripsOnSize = true; // the twin not laid out (hidden or detached): measure() builds the strips again once it has a size
          const H = m.labH || 31; // two lines 31 (14 + 17), the value alone 17
          if (m.labAt) { const [ox, oy, al] = m.labAt, l = X + ox - (al === 'right' ? W : al === 'center' ? W / 2 : 0); return [l, b.q.y + oy, l + W, b.q.y + oy + H]; }
          return m.labSide === 'above' ? [X - W / 2, b.q.y - m.h - 2 - H, X + W / 2, b.q.y - m.h - 2] : [X - W / 2, b.q.y + 2.4, X + W / 2, b.q.y + 2.4 + H];
        };
        for (const b of at) b.lb = labOf(b);
        if (stripsOnSize && resizeObs) { resizeObs.unobserve(host); resizeObs.observe(host); } // fires on the next frame the host has a size, even if it was never drawn hidden
        for (const a of at) {
          const m = a.m; if (!m.hx) continue;
          const w = m.w, h = m.h, X = a.q.x + (m.dx || 0), Y = a.q.y, mx0 = X - w * 0.3, mx1 = X + w * 0.3, lb = a.lb;
          // the tip (below the marker's middle), down to the label's top when it sits below
          const tip = [mx0, Y - h * 0.2, mx1, m.labSide === 'below' && lb ? Math.max(Y, lb[1]) : Y];
          // the gap to the label: up to its bottom when it sits above (under the label's part of the marker's middle);
          // across to its near edge when it sits beside or at a corner (Figma's side labels), over the rows it
          // shares with the marker
          let gap = null;
          if (lb && m.labSide === 'above') gap = [Math.max(mx0, lb[0]), lb[3], Math.min(mx1, lb[2]), Y - h * 0.9];
          else if (lb && m.labSide === 'side') {
            const t = Math.max(lb[1], Y - h + 2), btm = Math.min(lb[3], Y);
            if (lb[0] >= X) gap = [X, t, lb[0] + 0.5, btm];
            else if (lb[2] <= X) gap = [lb[2] - 0.5, t, X, btm];
          }
          for (const [k, r0, keep] of [[m.hx, tip, 'top'], [m.hy, gap, m.labSide === 'above' ? 'bottom' : '']]) {
            if (!r0) { k.style.display = 'none'; continue; }
            const r = r0.slice();
            let bad = r[2] - r[0] < 1 || r[3] - r[1] < 1;
            for (const b of at) {
              if (bad || b === a) continue;
              const bx = b.q.x + (b.m.dx || 0), bw = b.m.w, bh = b.m.h;
              // the neighbour's marker as drawn (its .hbm outline, without the neck), then its label
              for (const kb of [[bx - bw / 2 + 0.3, b.q.y - bh + 0.5, bx + bw / 2 - 0.3, b.q.y - bh * 0.09], b.lb]) {
                if (bad || !kb || !ov(r, kb)) continue;
                // reaching over one side trims that side; over the middle, the strip stops short of it at the end
                // it hangs from (the marker), or keeps its larger piece; nothing useful left, no strip
                if (kb[2] <= X - 1) r[0] = Math.max(r[0], kb[2]);
                else if (kb[0] >= X + 1) r[2] = Math.min(r[2], kb[0]);
                else {
                  const up = kb[1] - r[1], dn = r[3] - kb[3];
                  const cut = keep === 'top' ? 'bottom' : keep === 'bottom' ? 'top' : up >= dn ? 'bottom' : 'top';
                  if (cut === 'bottom') r[3] = Math.min(r[3], kb[1]); else r[1] = Math.max(r[1], kb[3]);
                }
              }
            }
            if (r[2] - r[0] < 4 || r[3] - r[1] < 1.5) bad = true;
            css(k, { left: r[0] - X, top: r[1] - Y, width: Math.max(r[2] - r[0], 0), height: Math.max(r[3] - r[1], 0), display: bad ? 'none' : '' });
          }
        }
      }
    }
    for (const m of pinsModel) {
      if (!m.node) continue;
      const q = proj(m.ll[0], m.ll[1]);
      // a pin cross-fading in starts at its predecessor's nudge and eases to its own as it fades in (the leaving
      // copy eases the other way), so the two copies meet instead of sitting apart
      let dx = m.dx || 0;
      if (m.node._fromDx !== undefined) {
        const o = m.node.style.opacity === '' ? 1 : clamp(+m.node.style.opacity, 0, 1);
        if (o >= 1) delete m.node._fromDx; else dx += (m.node._fromDx - dx) * (1 - o);
      }
      m.node.style.transform = `translate(${q.x + dx}px, ${q.y}px)`; m.node._dx = dx;
      m.node.style.visibility = q.visible === false ? 'hidden' : '';
      m.node.style.zIndex = m.z;
      m.q = q;
    }
    for (const d of apNodes) {
      const q = proj(d._ll[0], d._ll[1]);
      d.style.transform = `translate(${q.x + d._off[0]}px, ${q.y + d._off[1]}px)`;
      d.style.visibility = q.visible === false ? 'hidden' : '';
    }
    for (const lb of nbLabels) {
      if (!lb.node) continue;
      const q = proj(lb.at[0], lb.at[1]);
      lb.node.style.transform = nbTransform(q, lb.large);
      lb.node.style.visibility = q.visible === false ? 'hidden' : '';
    }
    // pins and labels fading out stay on their spot of the map, so a cross-fade happens in one place; a pin whose
    // successor is nudged differently (declutter) eases toward it as it fades, never jumping
    let dxNow = null;
    for (const f of fades) {
      const n = f.node; if (!f.remove || !n._ll || n.parentNode !== L.pins) continue;
      const q = proj(n._ll[0], n._ll[1]);
      let dx = n._dx || 0;
      if (n._pin) {
        if (!dxNow) dxNow = new Map(pinsModel.filter((m) => m.node).map((m) => [m.e.place, m.dx || 0]));
        const to = dxNow.get(n._pin.place);
        if (to !== undefined && to !== dx) { const o = n.style.opacity === '' ? 1 : clamp(+n.style.opacity, 0, 1); dx = to + (dx - to) * o; }
      }
      n.style.transform = n._nb ? nbTransform(q, n.classList.contains('lg')) : n._off ? `translate(${q.x + n._off[0]}px, ${q.y + n._off[1]}px)` : `translate(${q.x + dx}px, ${q.y}px)`;
      n.style.visibility = q.visible === false ? 'hidden' : '';
    }
  }

  // =====================================================================
  // typing ('nightlife' types itself after one tap)
  // =====================================================================
  function startTyping() {
    if (state.kind !== 'search' || state.typing) return;
    state.typing = true;
    const word = 'nightlife';
    L.fieldText.className = ''; L.fieldText.textContent = '';
    L.caret.style.opacity = 1;
    for (let i = 1; i <= word.length; i++) {
      clock.after(0.12 + i * 0.075, () => { state.search = word.slice(0, i); if (L.fieldText) L.fieldText.textContent = state.search; broadcast(); });
    }
    clock.after(0.12 + word.length * 0.075 + 0.3, () => { state.typing = false; goto(RESULTS); });
  }

  // =====================================================================
  // gestures
  // =====================================================================
  // the root's box, read once per event (the touch circles write layout in the same event)
  let lpEv = null, lpRect = null;
  function toLocal(cx, cy, r = root.getBoundingClientRect()) { return { x: (cx - r.left) * 402 / r.width, y: (cy - r.top) * 874 / r.height }; }
  function localPoint(ev) {
    if (ev !== lpEv) { lpEv = ev; lpRect = root.getBoundingClientRect(); }
    return toLocal(ev.clientX, ev.clientY, lpRect);
  }
  // Taps and navigation:
  //  - right after a tap changed the screen, taps are ignored for 0.45 s anywhere, and for 0.7 s
  //    within 30 pt of it (the second click of a double-click lands on what arrives in its place);
  //    real time, so it holds with a manual clock too. Screen changes nobody tapped (autoType, api,
  //    the site's panel) set no guard: what leaves takes no taps, and what arrives may take them.
  //  - a press that began before the screen changed never fires (the finger was on the old screen),
  //    and the change releases it (applyScreen), so a held finger never locks the twin.
  let suppressTap = false, pressed = null, pressedId = null, navAt = -1e9, tapNav = null;
  const NAV_GUARD = 450, NAV_NEAR = 700, NEAR = 30;
  const press = (n, on) => {
    if (n.classList.contains('lg')) return n.classList.toggle('pr', on);
    const t = n.classList.contains('pin') ? n.querySelector('.mk') || n : n; // a pin's own opacity belongs to its fade
    t.style.opacity = on ? '0.62' : '';
  };
  function releasePress() { if (pressed) press(pressed, false); pressed = null; pressedId = null; }
  function guarded(p, now) {
    if (!tapNav) return false;
    const dt = now - tapNav.t;
    return dt < NAV_GUARD || (dt < NAV_NEAR && Math.hypot(p.x - tapNav.x, p.y - tapNav.y) < NEAR);
  }
  function onTap(node, fn, o = {}) {
    let down = null;
    const dim = o.press !== false;
    node.addEventListener('pointerdown', (ev) => {
      if (pressed && pressed !== node) return;
      const now = performance.now(), p = localPoint(ev);
      if (guarded(p, now)) return;
      down = { x: p.x, y: p.y, t: now }; pressed = node; pressedId = ev.pointerId; if (dim) press(node, true);
    });
    const up = (ev, fire) => {
      if (dim) press(node, false);
      if (pressed === node) { pressed = null; pressedId = null; }
      if (!down) return;
      const p = localPoint(ev);
      const moved = Math.hypot(p.x - down.x, p.y - down.y) > 8;
      const stale = down.t < navAt; // the screen changed while the finger was down
      down = null;
      if (fire && !moved && !stale && !suppressTap) {
        ev.stopPropagation();
        const before = state.screen;
        fn(ev, p);
        if (state.screen !== before) tapNav = { x: p.x, y: p.y, t: performance.now() };
      }
    };
    node.addEventListener('pointerup', (ev) => up(ev, true));
    node.addEventListener('pointerleave', (ev) => up(ev, false));
    node.addEventListener('pointercancel', (ev) => up(ev, false));
  }

  function sheetDrag() {
    L.sheet.addEventListener('pointerdown', (ev) => {
      suppressTap = false;
      if (sheetKind !== 'card' && sheetKind !== 'list' && !pullTo) return;
      // an expanded card's details, and a list's rows, scroll under the finger (wheel scrolling is the browser's own)
      const body = ev.target.closest && ev.target.closest('.cardbody, .listbody');
      if (body) { bodyDrag = { body, y0: localPoint(ev).y, st0: body.scrollTop, id: ev.pointerId, active: false, samples: [] }; return; }
      if (ev.target.closest && ev.target.closest('.scroll')) return;
      drag = { y0: localPoint(ev).y, top0: S.top.value, id: ev.pointerId, active: false, samples: [], pull: sheetKind === 'card' || sheetKind === 'list' ? null : pullTo };
    });
    root.addEventListener('pointermove', (ev) => {
      if (bodyDrag && ev.pointerId === bodyDrag.id) {
        const b = bodyDrag, y = localPoint(ev).y, dy = y - b.y0;
        if (!b.active && Math.abs(dy) > 6) { b.active = true; suppressTap = true; releasePress(); try { root.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } }
        if (!b.active) return;
        if (sheetKind === 'list' && dy < 0 && S.top.value > cardLimits[0] + 0.5) {
          // a list not yet full screen: pushing its rows up raises the sheet first, as on iOS (from where the finger is)
          drag = { y0: y, top0: S.top.value, id: b.id, active: true, samples: [], pull: null }; bodyDrag = null;
        } else if (b.st0 <= 0 && dy > 0) {
          // pulled down at the top: the sheet takes over and collapses the card (or the full-screen list), as on iOS
          drag = { y0: b.y0, top0: S.top.value, id: b.id, active: true, samples: [], pull: null }; bodyDrag = null;
        } else {
          b.body.scrollTop = b.st0 - dy;
          b.samples.push({ t: ev.timeStamp || performance.now(), y }); if (b.samples.length > 6) b.samples.shift();
          return;
        }
      }
      if (!drag || ev.pointerId !== drag.id) return;
      const y = localPoint(ev).y, dy = y - drag.y0;
      if (!drag.active && Math.abs(dy) > 6) {
        drag.active = true; suppressTap = true;
        releasePress();
        try { root.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      }
      if (!drag.active) return;
      const [lo, hi] = cardLimits;
      let t = drag.top0 + dy;
      if (t < lo) t = lo - rubber(lo - t);
      if (t > hi) t = hi + rubber(t - hi);
      S.top.set(t);
      drag.samples.push({ t: ev.timeStamp || performance.now(), y: t }); // event time: a busy frame on the show PC doesn't turn a flick into a stop
      if (drag.samples.length > 6) drag.samples.shift();
    });
    const end = (ev) => {
      if (bodyDrag && ev.pointerId === bodyDrag.id) {
        const b = bodyDrag; bodyDrag = null;
        if (b.active) {
          // a flick keeps scrolling (velocity from the last 100 ms)
          const now = ev.timeStamp || performance.now(), sm = b.samples.filter((x) => now - x.t <= 100);
          const v = sm.length > 1 ? (sm[sm.length - 1].y - sm[0].y) / Math.max(1, sm[sm.length - 1].t - sm[0].t) * 1000 : 0;
          if (Math.abs(v) > 200) b.body.scrollBy({ top: -v * 0.25, behavior: 'smooth' });
          setTimeout(() => { suppressTap = false; }, 0);
        }
        return;
      }
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.active) return;
      // velocity from the last 100 ms only: a pull that stopped before release has none
      const now = ev.timeStamp || performance.now(), s = d.samples.filter((x) => now - x.t <= 100), a = s[0], b = s[s.length - 1];
      const v = s.length > 1 ? ((b.y - a.y) / Math.max(1, b.t - a.t)) * 1000 : 0; // pt/s
      const [lo, hi] = cardLimits;
      const projected = S.top.value + v * 0.18;
      if (d.pull) {
        // map sheet: pulled up far or fast enough opens the list, else it settles back
        if (projected < hi - 90 || v < -500) goto(d.pull);
        else S.top.to(hi, { response: 0.45, damping: 0.88, velocity: v });
      } else if (sheetKind === 'list') setListFull(projected < (lo + hi) / 2, v);
      else setExpanded(projected < (lo + hi) / 2, v);
      setTimeout(() => { suppressTap = false; }, 0);
    };
    root.addEventListener('pointerup', end, true);
    root.addEventListener('pointercancel', end, true);
    const lift = (ev) => { if (ev.pointerId === pressedId && pressed && !pressed.isConnected) releasePress(); };
    root.addEventListener('pointerup', lift, true);
    root.addEventListener('pointercancel', lift, true);
    onTap(L.handle, () => { if (sheetKind === 'card') setExpanded(!state.expanded, 0); else if (sheetKind === 'list') setListFull(!state.expanded, 0); else if (pullTo) goto(pullTo); });
  }
  // a list's sheet: full screen (Figma 684:19468 …) or at 226. Same screen, so no twin:screen; state.expanded says
  // which, in twin:state
  function setListFull(full, velocity = 0) {
    if (sheetKind !== 'list' || !cardLimits) return;
    // a flick's speed is capped: a fast pull down at the list's own height would otherwise carry the sheet off screen
    S.top.to(full ? cardLimits[0] : cardLimits[1], { response: 0.5, damping: 0.86, velocity: clamp(velocity, -1500, 1500) });
    if (state.expanded !== full) { state.expanded = full; broadcast(); }
  }
  const rubber = (d) => 60 * (1 - Math.exp(-d / 140));
  function setExpanded(expand, velocity = 0) {
    const sc = resolve(state.screen);
    if (!sc || sc.kind !== 'card') return;
    const [lo, hi] = cardLimits;
    S.top.to(expand ? lo : hi, { response: 0.5, damping: 0.86, velocity });
    if (expand === state.expanded) return; // a spring-back: same screen, no event
    state.expanded = expand;
    const id = expand ? sc.entry.expanded : sc.entry.card;
    state.screen = id;
    state.slug = slugOf({ ...sc, expanded: expand });
    emitScreen();
  }

  function touchLayer() {
    const live = new Map();
    root.addEventListener('pointerdown', (ev) => {
      const p = localPoint(ev);
      const c = el('div', 'touch', L.touches); css(c, { left: p.x, top: p.y });
      live.set(ev.pointerId, { node: c, s: new Spring(0.6, { response: 0.18, damping: 0.8 }).to(1), o: new Spring(1) });
    }, true);
    root.addEventListener('pointermove', (ev) => {
      const t = live.get(ev.pointerId); if (!t) return;
      const p = localPoint(ev); css(t.node, { left: p.x, top: p.y });
    }, true);
    const up = (ev) => {
      const t = live.get(ev.pointerId); if (!t) return;
      live.delete(ev.pointerId);
      t.s.to(1.25, { response: 0.3, damping: 1 }); t.o.to(0, { response: 0.25, damping: 1 });
      t.fading = true; touchFades.push(t);
    };
    root.addEventListener('pointerup', up, true);
    root.addEventListener('pointercancel', up, true);
    touchesLive = live;
  }
  let touchFades = [], touchesLive = new Map();

  // =====================================================================
  // frame
  // =====================================================================
  // the Turnside control: off, Figma's circle is 14 pt and clear and the symbol "Primary label"; lit, the circle is
  // 36 pt #D3EBFF and the symbol "Blue symbol" #0069ce. It grows as it fades in, on the spring (a little overshoot)
  let tsDrawn = NaN, introDrawn = NaN;
  function drawTs(p) {
    tsDrawn = p; const c = clamp(p, 0, 1);
    L.cTsBg.style.opacity = c >= 1 ? '' : String(+c.toFixed(4));
    L.cTsBg.style.transform = p === 1 ? '' : `scale(${(0.3889 + 0.6111 * p).toFixed(4)})`;
    L.cTs.style.color = c >= 1 ? '#0069ce' : c <= 0 ? 'var(--ink)' : `color-mix(in srgb, #0069ce ${(c * 100).toFixed(1)}%, var(--ink))`;
  }
  function frame(dt) {
    if (!root) return;
    let mapMoved = false;
    for (const k in S) { const moving = S[k].step(dt); if (moving && (k === 'lat' || k === 'lng' || k === 'zoom' || k === 'heading')) mapMoved = true; }
    if (S.ts.value !== tsDrawn) drawTs(S.ts.value);
    for (let i = fades.length - 1; i >= 0; i--) {
      const f = fades[i];
      if (f.delay > 0) { f.delay -= dt; continue; }
      f.spring.step(dt);
      // snap to the target when done: a layer left at .99995 would cut its glass off from the city
      const done = !f.spring.active, v = done ? f.spring.target : clamp(f.spring.value, 0, 1);
      f.node.style.opacity = v >= 1 ? '' : String(v);
      if (f.taps && (done || v > 0.6)) { f.node.style.pointerEvents = ''; f.taps = false; }
      if (done) { if (f.remove) f.node.remove(); fades.splice(i, 1); }
    }
    for (const t of [...touchesLive.values(), ...touchFades]) {
      t.s.step(dt); t.o.step(dt);
      t.node.style.transform = `scale(${t.s.value})`; t.node.style.opacity = t.o.value;
    }
    touchFades = touchFades.filter((t) => { if (!t.o.active) { t.node.remove(); return false; } return true; });

    // sheet geometry: tray (home) <-> floating sheet
    const m = clamp(S.morph.value, 0, 1.2);
    const mc = clamp(m, 0, 1);
    const top = lerp(783, S.top.value, mc);
    const left = lerp(24, 5, mc), width = lerp(354, 392, mc);
    const bottom = lerp(26, 5, mc);
    const sheetH = 874 - bottom - top;
    css(L.sheet, { left, width, top, height: sheetH });
    // glass: one backdrop layer morphs tray -> sheet; the tray's rim and light fade out above it as the
    // sheet's come in. Shadow on the clipping container (Figma: tray 0 1.5 4 #000405 .18, sheet 0 5 18 #122133 .18)
    gfx.morph(mc);
    show(L.gTray, 1 - smooth((mc - 0.05) / 0.45));
    L.sheet.style.boxShadow = `0 ${lerp(1.5, 5, mc).toFixed(2)}px ${lerp(4, 18, mc).toFixed(2)}px rgba(${Math.round(lerp(0, 18, mc))},${Math.round(lerp(4, 33, mc))},${Math.round(lerp(5, 51, mc))},.18)`;
    gfx.sizeSheet(width, sheetH, !!drag || S.top.active || S.morph.active);
    L.handle.style.left = (width / 2 - 22) + 'px';
    L.handle.style.opacity = clamp(m, 0, 1);
    if (S.intro.value !== introDrawn) { introDrawn = S.intro.value; drawIntro(introDrawn); }
    // a list swiped up past its rest (226) toward full screen: Show on map stays at 787, and the rows' scroll view
    // grows from its v1.4 bottom (773) to the sheet's bottom (869) as the sheet goes from 226 to 62, its last 136 pt
    // fading out under the button the way Figma's full-screen lists do (684:19468 …, "Scroll edge" 746:20734: the
    // rows show fully to 733, at 14% by 785, gone from 808), with room added under the last row so it can scroll up
    // clear of the fade (it ends at 733). Otherwise (sliding in from the map, its spring's overshoot past 226, the rubber band below)
    // both keep their 532 / 561 layout and ride the sheet, as in v1.4, so the L5 step from 473:8554 animates frame
    // for frame as before. Growing starts with a drag or expand() and ends once the sheet is back at 226.
    if (L.listScroll && L.listScroll.isConnected) {
      if ((drag && drag.active) || state.expanded) listGrow = true; else if (top >= LIST_TOP) listGrow = false;
      const tt = listGrow ? Math.min(top, LIST_TOP) : LIST_TOP, f = clamp((LIST_TOP - tt) / (LIST_TOP - LIST_FULL), 0, 1);
      L.listScroll.style.height = (758 + 96 * f - tt).toFixed(2) + 'px'; L.listFoot.style.top = (787 - tt).toFixed(2) + 'px';
      if (f !== L.listFade) {
        L.listFade = f;
        const mk = f > 0 ? `linear-gradient(to bottom, #000 calc(100% - ${(136 * f).toFixed(2)}px), rgba(0,0,0,${(1 - 0.86 * f).toFixed(3)}) calc(100% - ${(84 * f).toFixed(2)}px), rgba(0,0,0,${(1 - f).toFixed(3)}) calc(100% - ${(61 * f).toFixed(2)}px))` : '';
        L.listScroll.style.webkitMaskImage = mk; L.listScroll.style.maskImage = mk;
        if (L.listInner) L.listInner.style.height = (L.listInnerH + 126 * f).toFixed(2) + 'px'; // scrolled to the end, the last row ends at 733, above the fade
      }
    }
    // layers ride the sheet: content is laid out against its reference top
    for (const c of L.sheet.children) if (c.classList.contains('content')) { c.style.left = -left + 'px'; c.style.top = '0px'; }

    // card expansion progress
    let p = 0;
    if (sheetKind === 'card' && cardLimits) p = clamp((cardLimits[1] - S.top.value) / (cardLimits[1] - cardLimits[0]), 0, 1);
    if (L.cardDetails && L.cardDetails.isConnected) L.cardDetails.style.opacity = smooth((p - 0.35) / 0.5);
    if (L.cardCol && L.cardCol.isConnected) { const a = 1 - smooth(p / 0.45); L.cardCol.style.opacity = a.toFixed(3); L.cardCol.style.pointerEvents = p < 0.5 ? '' : 'none'; }
    if (L.cardExp && L.cardExp.isConnected) { const b = smooth((p - 0.35) / 0.45); L.cardExp.style.opacity = b.toFixed(3); L.cardExp.style.pointerEvents = p > 0.5 ? '' : 'none'; }
    // Figma's expanded rated cards draw no marker: it fades as the card rises over it
    const pinFade = L.cardExp && L.cardExp.isConnected ? 1 - smooth((p - 0.5) / 0.4) : 1;
    L.pins.style.opacity = pinFade < 1 ? pinFade.toFixed(3) : '';
    L.pins.classList.toggle('nohit', pinFade < 0.5); // hidden pins take no taps
    show(L.toolbar, sheetKind === 'card' ? smooth((p - 0.5) / 0.45) : 0);
    L.toolbar.style.pointerEvents = p > 0.9 ? 'auto' : 'none';
    if (sheetKind === 'card') {
      const sc = resolve(state.screen);
      if (sc && sc.kind === 'card') { const tp = cardScreenPose(sc.via || sc.list, sc.entry, p); S.lat.to(tp.lat, { response: drag ? 0.25 : 0.6 }); S.lng.to(tp.lng, { response: drag ? 0.25 : 0.6 }); }
    }

    // chrome
    // (each glass element fades on its own opacity, which never cuts its own glass off)
    const ctl = (sheetKind === 'card' ? 1 - smooth(p / 0.6) : 1) * clamp(S.controls.value, 0, 1);
    show(L.controls, ctl); L.controls.style.pointerEvents = ctl > 0.5 ? 'auto' : 'none';
    const lookTop = Math.min(669, lerp(669, top - 62, mc)); // home 669; else 62 above the sheet (blended through the morph, never below home)
    css(L.look, { top: lookTop });
    show(L.look, clamp((lookTop - 120) / 40, 0, 1));
    for (const c of L.chipRow.children) show(c, S.chips.value); L.chips.style.transform = `translateY(${(1 - S.chips.value) * 16}px)`; L.chips.style.pointerEvents = S.chips.value > 0.5 ? 'auto' : 'none';
    show(L.tag, S.tag.value); L.tag.style.pointerEvents = S.tag.value > 0.5 ? 'auto' : 'none';
    show(L.legend, S.legend.value);

    // map
    placePins();
    if (L.ctx && basemap && (mapMoved || L.mapDirty)) { geo.drawBasemap(L.ctx, basemap, getPose(), L.dpr || 2, districtTints()); L.mapDirty = false; }
  }

  // =====================================================================
  // events
  // =====================================================================
  function fire(type, detail) {
    window.dispatchEvent(new CustomEvent(type, { detail }));
    emitter.dispatchEvent(new CustomEvent(type, { detail }));
  }
  function snapshot() { return JSON.parse(JSON.stringify(state)); }
  function broadcast() { if (bc) try { bc.postMessage({ type: 'twin:state', state: snapshot() }); } catch (e) { /* ignore */ } fire('twin:state', snapshot()); }
  let lastEmit = null;
  function emitScreen() {
    // one twin:screen per screen change: the same screen (and via) twice in a row is not sent again
    const key = state.screen + '|' + (state.via || '');
    if (key === lastEmit) { broadcast(); return; }
    lastEmit = key;
    const sc = resolve(state.screen);
    const target = sc ? poseOf(sc) : getPose();
    const ts = geo.toScene(target.lat, target.lng);
    const hl = [];
    if (sc && (sc.kind === 'map' || sc.kind === 'card')) {
      for (const m of pinsModel) { const s = geo.toScene(m.p.lat, m.p.lng); hl.push({ id: m.p.id, name: m.p.name, lat: m.p.lat, lng: m.p.lng, x: +s.x.toFixed(1), y: +s.y.toFixed(1), cat: m.cat.id, state: m.selected ? 'selected' : sc.kind === 'map' ? 'ring' : 'pin' }); }
    }
    if (sc && sc.kind === 'results') {
      for (const pid of data.search.nightlife.places) { const p = data.placeById[pid]; hl.push({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, x: p.x, y: p.y, cat: 'nightlife', state: 'pulse' }); }
    }
    fire('twin:screen', { screen: state.screen, slug: state.slug, kind: state.kind, pose: { ...target, x: +ts.x.toFixed(1), y: +ts.y.toFixed(1) }, highlights: hl, state: snapshot() });
    broadcast();
    if (root && L.weather) scheduleGlassCheck(1200);
  }

  // =====================================================================
  // public API
  // =====================================================================
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = (c) => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f);
    return `rgb(${t(r)},${t(g)},${t(b)})`;
  }
  const api = {
    mount,
    // reset always sends twin:screen (the contract: on mount, reset and every change), even on the reset screen
    reset() { state.nb = 'tribeca'; state.turnside = true; state.perspective = '3d'; state.category = 'all'; lastEmit = null; goto(RESET_SCREEN); },
    // a card opened from outside shows its own list's pins (o.keepVia keeps the "All" map's)
    goto: (id, o) => {
      if (!resolve(id)) { console.warn('[twin] unknown screen', id); return false; }
      if (!(o && o.keepVia)) state.via = null;
      lastEmit = null; // the site asked: always answer with twin:screen
      return goto(id, o);
    },
    get state() { return snapshot(); },
    getPose,
    get glass() { return gfx ? gfx.tier : null; },
    setProjector(fn) { projectorFn = typeof fn === 'function' ? fn : null; },
    setClock(mode) { clock.setMode(mode); },
    step(dt = 1 / 60) { clock.tick(dt); },
    setScale,
    // on a list they take its sheet full screen and back (v1.5); on a card, as before
    expand: () => (sheetKind === 'list' ? setListFull(true) : setExpanded(true)), collapse: () => (sheetKind === 'list' ? setListFull(false) : setExpanded(false)),
    type: () => { if (state.kind !== 'search') goto(SEARCH); clock.after(0.4, startTyping); },
    screens() {
      return { home: HOME_IDS, overview: OVERVIEW, search: SEARCH, results: RESULTS, intro: INTRO, context: { ...CONTEXT },
        lists: data.lists.map((l) => ({ list: l.id, map: l.map, slug: l.slug, cards: l.entries.map((e) => [e.card, e.expanded]) })),
        all: Object.values(data.allByNb).map((l) => ({ list: l.id, map: l.map, slug: l.slug, figma: l.figma, places: l.entries.map((e) => e.place),
          cards: l.entries.filter((e) => data.cards[e.card].l === l).map((e) => [e.card, e.expanded]) })) };
    },
    glassCheck: () => glassCheck(),
    on: (type, fn) => emitter.addEventListener(type, (e) => fn(e.detail)),
    destroy() { clock.stop(); clock.clearTimers(); if (bc) bc.close(); if (resizeObs) resizeObs.disconnect(); host && host.remove(); root = null; warmLater = null; warmGen++; },
  };
  return api;
}

if (typeof window !== 'undefined') window.TurnsideTwin = { createTwin };
export default createTwin;
