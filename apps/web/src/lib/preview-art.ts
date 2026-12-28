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
  WEB: {
    ink: '#16296a',
    paper: '#647ef1',
    line: '#bddeff',
    emblem: '<circle r="34"/><ellipse rx="15" ry="34"/><path d="M-34 0H34M-29-17H29M-29 17H29"/>',
  },
  YOUTUBE: {
    ink: '#591c36',
    paper: '#de5348',
    line: '#ffcca4',
    emblem:
      '<rect x="-39" y="-27" width="78" height="54" rx="15"/><path d="M-8-12 14 0-8 12Z" fill="currentColor"/>',
  },
  UPLOAD: {
    ink: '#342461',
    paper: '#8561bf',
    line: '#efc3ff',
    emblem: '<path d="M-26-34H8L26-16V34H-26ZM8-34V-16H26M-12-3H11M-12 10H6"/>',
  },
  INSTAGRAM: {
    ink: '#60214b',
    paper: '#dc598d',
    line: '#ffda9e',
    emblem:
      '<rect x="-32" y="-32" width="64" height="64" rx="18"/><circle r="15"/><circle cx="19" cy="-19" r="2"/>',
  },
  TIKTOK: {
    ink: '#163543',
    paper: '#197c90',
    line: '#8eeaea',
    emblem:
      '<path d="M-19 18V-23L23-33V8M-19-9L23-19"/><ellipse cx="-28" cy="22" rx="10" ry="8"/><ellipse cx="14" cy="12" rx="10" ry="8"/>',
  },
  X: {
    ink: '#242741',
    paper: '#59647b',
    line: '#c0dff3',
    emblem: '<path d="M-31-29H-13L31 29H13ZM-30 29L-4 1M5-3 30-29"/>',
  },
};

/** A folded fan with a stable angle for each title. */
export function renderPreviewSvg(title: string, source: string): string {
  const { ink, paper, line, emblem } = Object.hasOwn(covers, source)
    ? covers[source as keyof typeof covers]
    : covers.WEB;
  const clean = escapeXml(
    Array.from(title.slice(0, 240).toWellFormed(), (ch) =>
      ch.charCodeAt(0) < 32 || ch === '\ufffe' || ch === '\uffff' ? ' ' : ch,
    )
      .slice(0, 120)
      .join(''),
  );
  const angle = Array.from(title.slice(0, 72)).reduce(
    (sum, ch) => (sum + ch.charCodeAt(0)) % 48,
    0,
  );
  const folds = Array.from(
    { length: 36 },
    (_, i) => `<use href="#leaf" transform="rotate(${88 - i * 5 - angle / 3} 203 283)"/>`,
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225" role="img" aria-label="${clean}">
    <defs>
      <linearGradient id="fold" x1="0" y1="0.3" x2="1" y2="0.2">
        <stop stop-color="${ink}"/><stop offset="0.72" stop-color="${paper}"/><stop offset="1" stop-color="${line}"/>
      </linearGradient>
      <path id="leaf" d="M-183 397V-174H134Q190-174 190-118V397Z" fill="url(#fold)" stroke="${line}" stroke-opacity=".5"/>
    </defs>
    <rect width="400" height="225" fill="${ink}"/>
    <g opacity=".86">${folds}</g>
    <g transform="translate(200 112)" fill="none" color="white" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <circle r="55" fill="${ink}" opacity=".88" stroke="none"/>${emblem}
    </g>
  </svg>`;
}
