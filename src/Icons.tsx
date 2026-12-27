/** Media Center artwork redrawn as SVG, traced from the ehres originals at their native pixel grid. */

/** Shared gradients. Mounted once, so every icon can refer to them. */
export function IconDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id="glyph" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#c9d8e6" />
        </linearGradient>
        <filter id="lift" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0.6" dy="0.9" stdDeviation="0.6" floodColor="#001030" floodOpacity=".75" />
        </filter>
        <radialGradient id="blueBall" cx=".5" cy="1.02" r="1.02">
          <stop offset="0" stopColor="#86f0ff" />
          <stop offset=".22" stopColor="#38b4fb" />
          <stop offset=".45" stopColor="#0b45dc" />
          <stop offset=".62" stopColor="#0420a4" />
          <stop offset="1" stopColor="#2a3cae" />
        </radialGradient>
        <linearGradient id="blueGloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1f0ff" stopOpacity=".95" />
          <stop offset="1" stopColor="#8f9be4" stopOpacity=".5" />
        </linearGradient>
        <linearGradient id="ballRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6e6ff" />
          <stop offset=".5" stopColor="#5a78e0" />
          <stop offset="1" stopColor="#b6f3ff" />
        </linearGradient>
        <radialGradient id="greenBall" cx=".5" cy="1.02" r="1.04">
          <stop offset="0" stopColor="#d6ff1c" />
          <stop offset=".2" stopColor="#94d80c" />
          <stop offset=".45" stopColor="#2f8f0c" />
          <stop offset=".64" stopColor="#11500e" />
          <stop offset="1" stopColor="#3f6a38" />
        </radialGradient>
        <linearGradient id="greenGloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef6e6" stopOpacity=".85" />
          <stop offset="1" stopColor="#9fc489" stopOpacity=".28" />
        </linearGradient>
        <linearGradient id="greenRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c4d8b8" />
          <stop offset=".5" stopColor="#3f8a26" />
          <stop offset="1" stopColor="#d9ff52" />
        </linearGradient>
        <linearGradient id="paneR" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7a07c" />
          <stop offset="1" stopColor="#d8380c" />
        </linearGradient>
        <linearGradient id="paneG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c0e08e" />
          <stop offset="1" stopColor="#5da92a" />
        </linearGradient>
        <linearGradient id="paneB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fcdf6" />
          <stop offset="1" stopColor="#1f74d2" />
        </linearGradient>
        <linearGradient id="paneY" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffdf7d" />
          <stop offset="1" stopColor="#f8a411" />
        </linearGradient>
        <linearGradient id="fadeRight">
          <stop offset="0" stopColor="#fff" stopOpacity=".62" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".6" stopColor="#fff" stopOpacity=".72" />
          <stop offset="1" stopColor="#fff" stopOpacity=".04" />
        </linearGradient>
        <linearGradient id="sheen">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity=".45" />
        </linearGradient>
        <radialGradient id="tileGloss" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(38 4) scale(190 66)">
          <stop offset="0" stopColor="#fff" stopOpacity=".6" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".33" />
          <stop offset="1" stopColor="#fff" stopOpacity=".13" />
        </radialGradient>
        <linearGradient id="tileGlossLow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".09" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tileRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".6" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".78" />
          <stop offset=".6" stopColor="#fff" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff" stopOpacity=".16" />
        </linearGradient>
        <linearGradient id="plate" x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#8296bb" />
          <stop offset=".45" stopColor="#1d3767" />
          <stop offset="1" stopColor="#04204f" />
        </linearGradient>
        <linearGradient id="plateRed" x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#d99a9a" />
          <stop offset=".45" stopColor="#a31c1c" />
          <stop offset="1" stopColor="#6d0808" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const gloss = (r: number) => `M${20 - r} 20A${r} ${r} 0 0 1 ${20 + r} 20C${20 + r * 0.5} ${20 - r * 0.2} ${20 - r * 0.5} ${20 - r * 0.2} ${20 - r} 20Z`;

export const Orb = () => (
  <svg viewBox="0 0 40 40">
    <circle cx="20" cy="20" r="19" fill="url(#greenBall)" />
    <g filter="url(#lift)">
      <path fill="url(#paneR)" d="M12 9.9C15 7.9 18.6 7.9 21.8 10L19.400 18.900C16.300 16.900 12.800 17 9.700 18.800Z" />
      <path fill="url(#paneG)" d="M22.900 10.600C26.200 12.600 29.800 12.400 33.400 10.100L31 19C27.600 21.100 23.900 21.300 20.500 19.500Z" />
      <path fill="url(#paneB)" d="M9.300 20C12.500 18.200 16 18.100 19.100 20.100L16.700 28.900C13.600 27 10 27 6.700 29Z" />
      <path fill="url(#paneY)" d="M20.200 20.700C23.600 22.600 27.100 22.400 30.700 20.200L28.300 29.100C24.900 31.300 21.200 31.500 17.800 29.600Z" />
    </g>
    <path d={gloss(17.6)} fill="url(#greenGloss)" opacity=".62" />
    <circle cx="20" cy="20" r="19" fill="none" stroke="url(#greenRim)" strokeWidth="1" />
  </svg>
);

const Ball = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 40 40">
    <circle cx="20" cy="20" r="19" fill="url(#blueBall)" />
    <path d={gloss(17.8)} fill="url(#blueGloss)" />
    <circle cx="20" cy="20" r="19" fill="none" stroke="url(#ballRim)" strokeWidth=".9" />
    <g filter="url(#lift)" fill="url(#glyph)">
      {children}
    </g>
  </svg>
);

export const BackBall = () => (
  <Ball>
    <path d="M7 20L18.500 9.500Q20.500 8 22 10Q23 11.700 21.500 13.200L17.800 17H31Q33 17 33 20T31 23H17.800L21.500 26.800Q23 28.300 22 30Q20.500 32 18.500 30.500Z" />
  </Ball>
);
export const PlayBall = () => (
  <Ball>
    <path d="M14.200 11.600Q14.200 9.800 15.900 10.600L30.300 18.700Q32 20 30.300 21.300L15.900 29.400Q14.200 30.200 14.200 28.400Z" />
  </Ball>
);
export const PauseBall = () => (
  <Ball>
    <rect x="12.800" y="10.800" width="5.400" height="18.400" rx="1.200" />
    <rect x="21.800" y="10.800" width="5.400" height="18.400" rx="1.200" />
  </Ball>
);

/** Transport glyphs on the original 38 x 31 grid, centred on 19,15.5. */
export const GLYPHS = {
  record: 'M13.300 15.500a5.700 5.700 0 1 0 11.400 0a5.700 5.700 0 1 0-11.400 0Z',
  guide: 'M11.500 9.700h3.400v3h-3.400zM11.500 14h3.400v3h-3.400zM11.500 18.300h3.400v3h-3.400zM16.200 9.700h10.300v3H16.200zM16.200 14h10.300v3H16.200zM16.200 18.300h10.300v3H16.200z',
  minus: 'M13.500 13.800h11v3.600h-11z',
  plus: 'M12.700 13.500h4.300V9.200h4v4.300h4.300v4H21v4.300h-4v-4.300h-4.300z',
  stop: 'M14 10.500h10v10H14z',
  rewind: 'M19 10v11l-8.600-5.500zM27.600 10v11L19 15.500z',
  forward: 'M19 10v11l8.600-5.500zM10.400 10v11l8.600-5.500z',
  previous: 'M11 8.700h2.700v13.600H11zM26.800 8.700v13.600L14.700 15.500z',
  next: 'M24.300 8.700H27v13.600h-2.700zM11.200 8.700v13.600l12.100-6.800z',
  sound: 'M9.800 13.200h2.600L16.700 8.700v13.600l-4.300-4.500H9.800zM18.600 11.600q3.300 3.900 0 7.800l1.500 1.300q4.400-5.200 0-10.400zM21.900 8.900q5.400 6.600 0 13.200l1.500 1.300q6.700-7.900 0-15.800z',
  muted: 'M9.800 13.200h2.600L16.700 8.700v13.600l-4.300-4.500H9.800zM20.400 13.100l2-2 2.300 2.300 2.300-2.300 2 2-2.300 2.300 2.300 2.300-2 2-2.300-2.300-2.300 2.300-2-2 2.300-2.300z',
} as const;

export const Glyph = ({ name }: { name: keyof typeof GLYPHS }) => (
  <svg viewBox="0 0 38 31">
    <path d={GLYPHS[name]} fill="url(#glyph)" filter="url(#lift)" />
  </svg>
);

// ---- start menu ------------------------------------------------------------

/** The glass around the selected action: rim, curved highlight and soft lower sheen. */
export const TileGlass = () => (
  <svg className="glass" viewBox="0 0 256 141" preserveAspectRatio="none">
    <path d="M2 2H254V28.500C170 26.500 84 36 2 66Z" fill="url(#tileGloss)" />
    <path d="M2 66C84 36 170 26.500 254 28.500V64C170 46 84 60 2 88Z" fill="url(#tileGlossLow)" />
    <rect x=".5" y=".5" width="255" height="140" rx="3" fill="none" stroke="#000a24" strokeOpacity=".75" />
    <rect x="1.500" y="1.500" width="253" height="138" rx="2.500" fill="none" stroke="url(#tileRim)" strokeWidth="1.200" />
  </svg>
);

const cells = (x: number, y: number, cols: number, rows: number, w: number, h: number, r = 0) =>
  Array.from({ length: cols * rows }, (_, i) => (
    <rect key={i} x={x + (i % cols) * w} y={y + Math.floor(i / cols) * h} width={w - 1} height={h - 1} rx={r} />
  ));
const bars = (list: [number, number, number, number][]) =>
  list.map(([x, y, w, h]) => <rect key={`${x}.${y}`} x={x} y={y} width={w} height={h} />);

/** Unselected actions, on their original 162 x 91 canvas. Grids fade out to the right. */
export const SMALL = {
  music: { grid: true, body: cells(27, 18, 6, 3, 18, 18) },
  movies: { grid: true, body: cells(27, 14.500, 5, 2, 22.800, 30.800) },
  shelf: {
    grid: true,
    body: (
      <>
        {bars([[27, 28, 24, 36], [52, 28, 5, 36], [72, 28, 5, 36], [78, 28, 5, 36], [84, 28, 25, 36], [110, 28, 24, 36]])}
        <path d="M65 28l5 1-8 35-5-1z" />
      </>
    ),
  },
  tv: { grid: true, body: bars([[27, 35, 24, 18], [52, 30, 36, 27], [89, 35, 24, 18], [114, 35, 24, 18]]) },
  pictures: {
    grid: true,
    body: bars([
      [27, 18, 23, 17.500], [51, 18, 13, 17.500], [65, 18, 23, 17.500], [89, 18, 23, 17.500], [113, 18, 23, 17.500],
      [27, 36.500, 23, 18], [51, 36.500, 48, 18], [100, 36.500, 23, 18], [124, 36.500, 12, 18],
      [27, 55.500, 23, 17], [51, 55.500, 24, 17], [76, 55.500, 23, 17], [100, 55.500, 12, 17], [113, 55.500, 23, 17],
    ]),
  },
  videos: { grid: true, body: cells(27, 20, 5, 3, 22.800, 17) },
  extras: { grid: true, body: cells(22, 12, 6, 3, 22, 22, 3) },
  star: { body: <path d="M81 20l5.400 16.800H104L89.800 47.200l5.600 16.900L81 53.600 66.600 64.100l5.600-16.900L58 36.800h17.600z" /> },
  disc: { body: <path fillRule="evenodd" d="M81 23a22.500 22.500 0 1 0 0 45a22.500 22.500 0 0 0 0-45zm0 18a4.500 4.500 0 1 1 0 9a4.500 4.500 0 0 1 0-9z" /> },
  search: {
    body: (
      <>
        <path fillRule="evenodd" d="M77 20.500a20.500 20.500 0 1 0 0 41a20.500 20.500 0 0 0 0-41zm0 5.500a15 15 0 1 1 0 30a15 15 0 0 1 0-30z" />
        <path d="M91 55.500l4-3.500 5 3 15.500 10.500q3 2.500 1 6t-6 1.500L95 62.500z" />
      </>
    ),
  },
  mediaonly: {
    body: (
      <>
        <path d="M95.500 63.700A22 22 0 1 1 102 53" fill="none" stroke="url(#sheen)" strokeWidth="3" />
        <path d="M74 32.500q0-3 2.500-1.500l20.500 12.500q2 1.500 0 3L76.500 59.500q-2.500 1.500-2.500-1.500z" />
        <path d="M90 60.500h15v13H90zM92.500 60v-2.500a5 5 0 0 1 10 0V60" stroke="url(#sheen)" strokeWidth="1.600" />
      </>
    ),
  },
  power: {
    body: (
      <g fill="none" stroke="url(#sheen)">
        <rect x="62.500" y="26.500" width="38" height="38" rx="4" strokeWidth="2.600" />
        <circle cx="81.500" cy="46.500" r="11" strokeWidth="1.700" />
        <path d="M81.500 39v15" stroke="#fff" strokeOpacity=".8" strokeWidth="3.600" />
      </g>
    ),
  },
  settings: {
    body: (
      <g fill="none" stroke="url(#sheen)">
        <rect x="62.500" y="26.500" width="38" height="38" rx="4" strokeWidth="2.600" />
        <path d="M72.500 46l6.500 7L92.500 40" strokeWidth="4.200" />
      </g>
    ),
  },
} as const;
export type SmallIcon = keyof typeof SMALL;

export const Small = ({ name }: { name: SmallIcon }) => {
  const icon = SMALL[name];
  return (
    <svg viewBox="0 0 162 91">
      {'grid' in icon ? (
        <>
          <mask id={`fade-${name}`} maskUnits="userSpaceOnUse" x="0" y="0" width="162" height="91">
            <rect x="20" width="122" height="91" fill="url(#fadeRight)" />
          </mask>
          <g fill="#fff" mask={`url(#fade-${name})`}>
            {icon.body}
          </g>
        </>
      ) : (
        <g fill="url(#sheen)">{icon.body}</g>
      )}
    </svg>
  );
};

const Plate = ({ x, big, red, children }: { x: number; big?: boolean; red?: boolean; children: React.ReactNode }) => {
  const s = big ? 55 : 48;
  return (
    <g transform={`translate(${x - s / 2} ${71 - s / 2})`} opacity={big ? 1 : 0.24}>
      <rect x="1" y="1" width={s - 2} height={s - 2} rx="4" fill={big ? `url(#${red ? 'plateRed' : 'plate'})` : 'none'} stroke="#e6eefb" strokeWidth={big ? 2.200 : 2} />
      <g transform={`translate(${s / 2} ${s / 2})`} fill="none" stroke="#dfe8f6" strokeWidth="5">
        {children}
      </g>
    </g>
  );
};

/** Selected artwork that is plain enough to draw instead of using a bitmap. */
export const LARGE = {
  settings: (
    <svg viewBox="0 0 256 141">
      <Plate x={63}><path d="M-8 0H8M0-8V8" /></Plate>
      <Plate x={127} big><path d="M-15 1L-5 11 16-10" strokeWidth="6.500" /></Plate>
      <Plate x={191}><path d="M-8 0H8" /></Plate>
    </svg>
  ),
  power: (
    <svg viewBox="0 0 256 141">
      <Plate x={63}><path d="M6-8a6 6 0 1 1-6 6M-2-2L-12 9v4h5" strokeWidth="3" /></Plate>
      <Plate x={127} big red><circle r="15" strokeWidth="2.600" /><path d="M0-8V8" strokeWidth="5" /></Plate>
      <Plate x={191}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0-6V-13" strokeWidth="3" transform={`rotate(${a})`} />)}
      </Plate>
    </svg>
  ),
} as const;
