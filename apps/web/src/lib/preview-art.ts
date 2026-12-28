function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (ch) => {
    switch (ch) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case '"':
        return '&quot;';
      case "'":
        return '&apos;';
      default:
        return ch;
    }
  });
}

// Source artwork is independent of the viewer's theme. Keep the title in the
// accessible name only. No remote fonts, tracker URLs or executable SVG.
const covers = {
  WEB: { ink: '#16296a', ridge: '#4162ce', sky: '#bddeff', sun: '#fa8949' },
  YOUTUBE: { ink: '#591c36', ridge: '#ce4944', sky: '#ffd5b3', sun: '#f46a36' },
  UPLOAD: { ink: '#342461', ridge: '#8561bf', sky: '#e1cdff', sun: '#f48c76' },
  INSTAGRAM: { ink: '#60214b', ridge: '#c94a81', sky: '#ffda9e', sun: '#fa704d' },
  TIKTOK: { ink: '#163543', ridge: '#197c90', sky: '#afe4df', sun: '#fd9058' },
  X: { ink: '#242741', ridge: '#59647b', sky: '#c0dff3', sun: '#e87b5b' },
};

/** One landscape print per title. Keep the lake opening and the sun inside
 * the central square so the small, cropped editions retain their focal point. */
export function renderPreviewSvg(title: string, source: string): string {
  const { ink, ridge, sky, sun } = Object.hasOwn(covers, source)
    ? covers[source as keyof typeof covers]
    : covers.WEB;
  const clean = escapeXml(
    Array.from(title.slice(0, 240).toWellFormed(), (ch) =>
      ch.charCodeAt(0) < 32 || ch === '\ufffe' || ch === '\uffff' ? ' ' : ch,
    )
      .slice(0, 120)
      .join(''),
  );
  const identity = `${title.slice(-240)}|${source.slice(0, 16)}`;
  let seed = 2166136261;
  for (let index = 0; index < identity.length; index++) {
    seed = Math.imul(seed ^ identity.charCodeAt(index), 16777619);
  }
  // Spread differences at the end of a title across the whole composition.
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  seed ^= seed >>> 16;
  const edition = (seed >>> 1) % 3;
  const peak = (edition === 1 ? 169 : 82) + ((seed >>> 3) % 40);
  const height = (edition === 2 ? 72 : 27) + ((seed >>> 9) % 30);
  const east = (edition === 2 ? 40 : 75) + ((seed >>> 14) % 32);
  const light = (edition === 1 ? 236 : 187) + ((seed >>> 19) % 31);
  const radius = 26 + ((seed >>> 24) % 21);
  const sunY = (edition === 2 ? 117 : 95) - radius;
  const coast = seed & 8 ? 'translate(400) scale(-1 1)' : 'translate(0)';
  const paper = '#fff6e2';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225" role="img" aria-label="${clean}">
  <defs>
    <linearGradient id="air" x2="0" y2="1">
      <stop stop-color="${sky}"/><stop offset=".57" stop-color="${paper}"/>
    </linearGradient>
    <linearGradient id="lake" x2="0" y2="1">
      <stop stop-color="${sky}"/><stop offset="1" stop-color="${ridge}"/>
    </linearGradient>
    <pattern id="etch" width="8" height="9" patternUnits="userSpaceOnUse">
      <path fill="${paper}" d="M0 9 8 0 1 9M0 5 4 0H3M4 9 8 4V5"/>
    </pattern>
    <pattern id="ripples" width="119" height="23" patternUnits="userSpaceOnUse">
      <path fill="${paper}" d="M0 2Q23 0 56 2L17 3M74 5Q85 3 119 5M31 10Q59 7 100 10L48 11M3 16Q19 13 40 16M55 20Q72 17 107 20"/>
      <path fill="${ink}" d="M2 7Q13 5 28 7M41 14Q71 12 101 14M8 20Q25 18 46 20" opacity=".6"/>
    </pattern>
    <path id="rock" d="M-185 105l48-36 11-2 22-18 15 3 19-15 9 3 24-19 7 1 12-10 5 1L0 0l10 12 7 2 12 14 8 2 10 12 6-2 25 19 9-1 33 21 27 6 49 25v30h-381Z"/>
    <g id="summit">
      <use href="#rock" fill="${ridge}"/>
      <use href="#rock" fill="url(#etch)" opacity=".65"/>
      <path fill="${ink}" opacity=".65" d="M0 0-25 38-23 31-70 68-57 50-104 75-52 34-61 47-25 22-33 33ZM-81 49l-57 33 32-27-5 8ZM33 40l26 30-13-5-26-30Z"/>
      <path fill="${paper}" d="M0 0l10 12 7 2 12 14 8 2 10 12 6-2 25 19 9-1 33 21-34-14 8 9-44-26 6 9-32-23 6 11-23-22 6 17-14-19 4-7-15 10 8-11-21 8 6-9 5 1Z"/>
      <path fill="${paper}" d="M-37 21l-15 16 20-9-36 25 14-14-24 13ZM7 8l33 30-28-22ZM14 45l17 13 10 18ZM-103 50l10 2 8 8-18-5-13 6Z"/>
    </g>
    <path id="fir" d="M0 0l5-12H2l5-10H5l5-17 5 17h-2l5 10h-3l5 12Z"/>
    <g id="pines">
      <use href="#fir" transform="scale(.7 .66)"/>
      <use href="#fir" transform="translate(8) scale(.85 1)"/>
      <use href="#fir" transform="translate(20) scale(.6 .5)"/>
      <use href="#fir" transform="translate(27) scale(.9 .74)"/>
      <use href="#fir" transform="translate(40) scale(.66 .44)"/>
    </g>
  </defs>
  <rect width="400" height="225" fill="url(#air)"/>
  <g${seed & 1 ? ' transform="translate(400) scale(-1 1)"' : ''}>
    <circle cx="${light}" cy="${sunY}" r="${radius}" fill="${sun}"/>
    <path fill="${paper}" d="M-10 38Q20 35 62 37L118 39H0M156 76Q176 74 193 75L243 76ZM235 68l43-4 52 4ZM307 29l38-2 60 3Z" opacity=".82"/>
    <path fill="${ink}" d="M0 15q8-2 13 2 4-7 13-6-8 1-12 10-5-5-14-6M23 0q6-2 9 1 3-5 9-4-5 1-8 7-4-4-10-4" transform="translate(${edition === 1 ? 86 : light + 40} ${Math.min(21, sunY - 34)}) scale(.8)"/>
    <path fill="${ridge}" opacity=".38" d="M0 106l70-11 13 5 63-28 16 8 4-1 18 8 5-1 31 19 22-9 7 1 23-10 10 3 21-13 17-4 19-16 61 20v88H0Z"/>
    <use href="#summit" transform="translate(${edition === 2 ? 276 : 337} ${east}) scale(-.94 .78)" opacity=".8"/>
    ${edition === 1 ? '<use href="#summit" transform="translate(90 61) scale(-.93 .9)" opacity=".72"/>' : ''}
    <use href="#summit" transform="translate(${peak} ${height}) scale(1 ${((148 - height) / 100).toFixed(2)})"/>
    <path fill="${ink}" opacity=".38" d="M0 74l39 11 69 27 9-4 22 6 13 11 64 20 51-14 39-19 48-10 46-23v75H0Z"/>
    <g fill="${ink}" transform="${coast}">
      <path d="M0 91q34 8 72 27l25 4 15 8 29 4 55 19H0ZM400 110l-47 8-44 18-28 3-43 13h162Z"/>
      <use href="#pines" transform="translate(-4 114) scale(1.2 1.26)"/>
      <use href="#pines" transform="translate(40 127) scale(1 .85)"/>
      <use href="#pines" transform="translate(84 135) scale(.75 .56)"/>
      <use href="#pines" transform="translate(121 142) scale(.67 .38)"/>
      <use href="#pines" transform="translate(276 146) scale(.74 .31)"/>
      <use href="#pines" transform="translate(310 139) scale(.92 .58)"/>
      <use href="#pines" transform="translate(348 128) scale(1.1 .95)"/>
      <path fill="url(#etch)" opacity=".27" d="M0 120l34 1 77 23H0ZM400 126l-23 2-37 17h60Z"/>
    </g>
    <path fill="url(#lake)" d="M0 149H400V225H0Z"/>
    <path fill="${ink}" transform="${coast}" d="M0 149h194l-125 9 53 3-122 9ZM400 149H246l68 5-12 4 98 8Z"/>
    <path fill="url(#ripples)" opacity=".78" d="M0 149H400V225H0Z"/>
    <g transform="translate(${light} 149)">
      <path fill="${paper}" d="M-32 0h64l-11 2h-43ZM-27 5Q0 3 28 5L-7 7ZM-14 11Q8 8 32 11L-3 13ZM-34 17L8 15 20 18ZM-15 23l31-2 21 2ZM-23 31Q0 28 32 31L-4 33ZM-38 42l33-4 23 3ZM-18 53l42-3 13 3ZM-8 67l28-3 19 3Z"/>
    </g>
    ${
      edition === 0
        ? `<g transform="translate(${light - 51} 188)">
      <path fill="${ink}" d="M-15 0h29l-6 4H-10ZM1-2v-27L14-3Z"/>
      <path fill="${paper}" d="M-1-2h-15l15-29Z"/>
      <path fill="${ink}" opacity=".45" d="M-9 6h20l-6 2H-5ZM-4 10h10l-5 2Z"/>
    </g>`
        : ''
    }
    <path fill="${ink}" transform="${coast}" d="M-10 184q16-2 44 8l7-1 11 7 9-1 26 10 20 2 38 16H0ZM400 203l-22 1-14 4-27 1-22 7-39 9h124Z"/>
  </g>
</svg>`;
}
