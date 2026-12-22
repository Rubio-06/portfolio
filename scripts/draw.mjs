// Generates every hand-drawn asset of the site. Run "pnpm draw" after a change, then commit the result.
// - src/drawings/*.svg: inlined in the pages, coloured by the CSS variables of the theme.
// - public/assets/drawings/*.svg: same sketches as image files, one per theme.
// - src/styles/sketch.css: outlines of boxes, buttons and tiles, as CSS variables.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import rough from 'roughjs/bundled/rough.cjs.js';

const generator = rough.generator();
let seed = 1;

class Drawing {
  body = '';
  open = (cls, extra = '') => {
    this.body += `<g class="${cls}"${extra}>`;
    return this;
  };
  close = () => {
    this.body += '</g>';
    return this;
  };
  path(d, fill, stroke = 'none', width = 0) {
    const line =
      stroke === 'none'
        ? ''
        : ` stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
    this.body += `<path d="${d.replace(/(\d+\.\d)\d+/g, '$1')}" fill="${fill}"${line}/>`;
  }
  put(shape, stroke = 'var(--ink-line)') {
    for (const { d, strokeWidth, stroke: s } of generator.toPaths(shape)) {
      if (s !== 'none') this.path(d, 'none', stroke, strokeWidth);
    }
  }
  poly(points, fill, options, stroke) {
    if (fill) this.path(polygon(points), fill);
    this.put(generator.linearPath(points, opt(options)), stroke);
  }
  hatch(points, options, stroke) {
    const shape = generator.polygon(
      points,
      opt({
        stroke: 'none',
        fill: '#111',
        fillStyle: 'hachure',
        hachureGap: 11,
        hachureAngle: -62,
        fillWeight: 1.1,
        ...options,
      }),
    );
    for (const set of generator.toPaths(shape)) {
      if (set.strokeWidth && set.d)
        this.path(set.d, 'none', stroke ?? 'var(--ink-line)', set.strokeWidth);
    }
  }
  line(coords, options, stroke) {
    this.put(generator.line(...coords, opt(options)), stroke);
  }
  circle(x, y, d, options, stroke, fill) {
    if (fill) this.body += `<circle cx="${x}" cy="${y}" r="${d / 2}" fill="${fill}"/>`;
    this.put(generator.circle(x, y, d, opt(options)), stroke);
  }
  rect(x, y, w, h, fill, options, stroke) {
    if (fill) this.path(`M${x} ${y}h${w}v${h}h${-w}z`, fill);
    this.put(generator.rectangle(x, y, w, h, opt(options)), stroke);
  }
  curve(d, options, stroke) {
    this.put(generator.path(d, opt(options)), stroke);
  }
  svg(viewBox, attrs = '') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${attrs}>${this.body}</svg>`;
  }
}

const opt = (o = {}) => ({
  roughness: 1.1,
  bowing: 1,
  strokeWidth: 1.4,
  seed: seed++,
  stroke: '#000',
  ...o,
});
const polygon = (points) => `M${points.map((p) => p.join(' ')).join('L')}Z`;

/* Landscape ------------------------------------------------------------- */

const pine = (g, x, y, h) => {
  const w = h * 0.46;
  const base = y - h * 0.17;
  const top = y - h;
  const H = base - top;
  g.open('tree', ` data-origin="${Math.round(x)} ${Math.round(y)}"`);
  g.poly(
    [
      [x - h * 0.035, y + 5],
      [x - h * 0.03, base - 4],
      [x + h * 0.03, base - 4],
      [x + h * 0.035, y + 5],
    ],
    'var(--trunk)',
    { strokeWidth: 1.2, roughness: 0.4 },
  );
  for (const [a, z, k] of [
    [0.5, 1, 1],
    [0.24, 0.7, 0.76],
    [0, 0.42, 0.5],
  ]) {
    const A = [x, top + H * a];
    const L = [x - (w / 2) * k, top + H * z];
    const R = [x + (w / 2) * k, top + H * z];
    const M = [x, top + H * z - h * 0.035];
    g.poly([A, R, M, L, A], 'var(--pine)', { strokeWidth: 1.3, roughness: 0.5, bowing: 0.6 });
    g.hatch([A, M, [x + (w / 2) * k * 0.86, top + H * z - 2]], { hachureGap: 6, fillWeight: 0.8 });
  }
  g.close();
};

const grass = (g, x, y, h) => {
  for (const [dx, k] of [
    [-h * 0.5, 0.7],
    [-h * 0.22, 1],
    [h * 0.06, 1.15],
    [h * 0.32, 0.9],
    [h * 0.6, 0.62],
  ]) {
    g.path(
      `M${x + dx * 0.3} ${y}Q${x + dx * 0.4} ${y - h * k * 0.6} ${x + dx} ${y - h * k}`,
      'none',
      'var(--grass)',
      2,
    );
  }
};

const bezierY = (P, x) => {
  for (let t = 0; t <= 1; t += 0.005) {
    const u = 1 - t;
    const at = (i) =>
      u ** 3 * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t ** 3 * P[3][i];
    if (at(0) >= x) return at(1);
  }
  return P[3][1];
};

const landscape = () => {
  const g = new Drawing();
  seed = 41;
  g.open('layer sky', ' data-depth="0.3"').open('day');
  g.circle(1160, 86, 104, { strokeWidth: 1.6 }, undefined, 'var(--star)');
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7 + 0.1;
    const r = 66;
    const q = r + (i % 2 ? 9 : 20);
    g.open('ray', ` data-odd="${i % 2}"`);
    g.line(
      [1160 + Math.cos(a) * r, 86 + Math.sin(a) * r, 1160 + Math.cos(a) * q, 86 + Math.sin(a) * q],
      { strokeWidth: 1.6 },
    );
    g.close();
  }
  for (const [x, y] of [
    [790, 60],
    [840, 84],
    [760, 96],
  ]) {
    g.open('bird').curve(`M${x} ${y}q10 -12 18 0q9 -12 18 0`, { strokeWidth: 1.5, roughness: 0.6 });
    g.close();
  }
  g.close().open('night');
  g.circle(1160, 86, 104, { strokeWidth: 1.6 }, undefined, 'var(--star)');
  for (const [x, y] of [
    [930, 40],
    [1020, 120],
    [1290, 50],
    [1370, 130],
    [860, 110],
    [700, 70],
  ]) {
    g.open('twinkle');
    g.line([x - 6, y, x + 6, y], { strokeWidth: 1.2 }, 'var(--star)');
    g.line([x, y - 6, x, y + 6], { strokeWidth: 1.2 }, 'var(--star)');
    g.close();
  }
  g.close().close();

  const range = (cls, depth, points, fill, shadows, gap) => {
    g.open(`layer ${cls}`, ` data-depth="${depth}"`);
    g.path(`M${points.map((p) => p.join(' ')).join('L')}L1460 560L-20 560Z`, fill);
    g.open('ridge').put(generator.linearPath(points, opt()));
    g.close();
    for (const s of shadows) g.hatch(s, { hachureGap: gap });
    g.close();
  };
  range(
    'far',
    0.2,
    [
      [-20, 250],
      [70, 170],
      [150, 210],
      [290, 96],
      [380, 150],
      [450, 120],
      [600, 220],
      [720, 160],
      [860, 108],
      [930, 170],
      [1010, 150],
      [1130, 216],
      [1260, 170],
      [1350, 120],
      [1460, 190],
    ],
    'var(--hill-1)',
    [
      [
        [290, 96],
        [380, 150],
        [396, 250],
        [330, 230],
      ],
      [
        [860, 108],
        [930, 170],
        [940, 250],
        [885, 220],
      ],
      [
        [70, 170],
        [150, 210],
        [150, 270],
        [100, 250],
      ],
      [
        [1350, 120],
        [1460, 190],
        [1460, 250],
        [1385, 225],
      ],
    ],
    11,
  );
  range(
    'mid',
    0.12,
    [
      [-20, 300],
      [60, 276],
      [180, 216],
      [270, 246],
      [400, 190],
      [520, 250],
      [640, 290],
      [780, 230],
      [880, 200],
      [1000, 262],
      [1110, 240],
      [1240, 282],
      [1360, 236],
      [1460, 262],
    ],
    'var(--hill-2)',
    [
      [
        [400, 190],
        [520, 250],
        [530, 320],
        [440, 300],
      ],
      [
        [880, 200],
        [1000, 262],
        [1000, 322],
        [915, 300],
      ],
      [
        [180, 216],
        [270, 246],
        [280, 310],
        [210, 300],
      ],
    ],
    10,
  );

  const near = [
    [-20, 326],
    [160, 300],
    [360, 322],
    [620, 344],
    [900, 316],
    [1160, 336],
    [1300, 312],
    [1460, 322],
  ];
  g.open('layer near', ' data-depth="0.05"');
  g.path(`M${near.map((p) => p.join(' ')).join('L')}L1460 440L-20 440Z`, 'var(--hill-3)');
  g.put(generator.curve(near, opt()));
  g.close();
  g.open('water');
  g.path('M-20 362L1460 362L1460 440L-20 440Z', 'var(--lake)');
  g.line([-20, 362, 1460, 362], {});
  for (const [x, y, w] of [
    [430, 380, 90],
    [560, 396, 60],
    [860, 378, 110],
    [940, 400, 70],
    [720, 412, 120],
    [1040, 386, 60],
    [380, 404, 50],
  ]) {
    g.open('wave').curve(`M${x} ${y}q${w / 8} -5 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0`, {
      strokeWidth: 1.2,
      roughness: 0.5,
    });
    g.close();
  }
  g.close();

  g.open('boat', ' data-origin="700 394"');
  const at = (points) => points.map(([u, v]) => [700 + u, 376 + v]);
  g.line([700, 378, 700, 290], { strokeWidth: 2.6, roughness: 0.4 });
  g.open('flag', ' data-origin="700 298"').poly(
    at([
      [0, -84],
      [20, -78],
      [0, -72],
      [0, -84],
    ]),
    'var(--star)',
    { strokeWidth: 1.1, roughness: 0.4 },
  );
  g.close();
  g.poly(
    at([
      [5, -68],
      [5, -10],
      [46, -10],
      [5, -68],
    ]),
    'var(--sail)',
    { roughness: 0.7 },
  );
  g.poly(
    at([
      [-5, -58],
      [-5, -10],
      [-34, -10],
      [-5, -58],
    ]),
    'var(--sail)',
    { roughness: 0.7 },
  );
  g.line([664, 370, 750, 370], { strokeWidth: 1.8, roughness: 0.5 });
  g.poly(
    at([
      [-48, 0],
      [56, 0],
      [38, 18],
      [-32, 18],
      [-48, 0],
    ]),
    'var(--hill-4)',
    { roughness: 0.7 },
  );
  g.close();

  g.open('shore');
  g.path('M-20 372C120 356 260 372 420 440L-20 440Z', 'var(--hill-4)');
  g.path('M1460 366C1330 356 1180 384 1040 440L1460 440Z', 'var(--hill-4)');
  const left = [
    [-20, 372],
    [120, 356],
    [260, 372],
    [420, 440],
  ];
  const right = [
    [1040, 440],
    [1180, 384],
    [1330, 356],
    [1460, 366],
  ];
  for (const [side, trees, tufts] of [
    [
      left,
      [
        [18, 104],
        [112, 96],
        [62, 140],
        [178, 82],
        [236, 62],
      ],
      [
        [88, 15],
        [146, 13],
        [210, 14],
        [290, 12],
        [350, 11],
        [32, 14],
      ],
    ],
    [
      right,
      [
        [1424, 112],
        [1322, 104],
        [1376, 146],
        [1262, 78],
        [1206, 58],
      ],
      [
        [1350, 15],
        [1290, 13],
        [1236, 14],
        [1168, 12],
        [1110, 11],
        [1404, 14],
      ],
    ],
  ]) {
    for (const [x, h] of trees) pine(g, x, bezierY(side, x) + 5, h);
    for (const [x, h] of tufts) grass(g, x, bezierY(side, x) + 4, h);
  }
  g.close();
  return g.svg('0 0 1440 440', ' preserveAspectRatio="xMidYMax slice"');
};

/* Project and article sketches ------------------------------------------ */

/**
 * Part of a sketch that moves on the site (see src/scripts/live.ts).
 * "at" is the moment it starts in the loop, in seconds; "origin" the point it turns or grows around.
 */
const play = (g, effect, at, draw, origin) => {
  g.open(
    'play',
    ` data-play="${effect}" data-at="${at}"${origin ? ` data-origin="${origin}"` : ''}`,
  );
  draw();
  g.close();
};

const sketches = {
  article(g) {
    const w = { strokeWidth: 1.7 };
    g.rect(70, 40, 190, 180, 'var(--card)', w);
    play(g, 'write', 0, () => g.line([92, 72, 220, 72], { strokeWidth: 3.5 }));
    play(g, 'write', 0.4, () =>
      [236, 228, 238, 210, 234, 170].forEach((x, i) =>
        g.line([92, 98 + i * 18, x, 98 + i * 18], { strokeWidth: 1.3 }, 'var(--stroke)'),
      ),
    );
    const pencil = () => {
      g.poly(
        [
          [268, 196],
          [332, 84],
          [348, 93],
          [284, 206],
          [264, 214],
          [268, 196],
        ],
        'var(--star)',
        w,
      );
      g.line([324, 98, 340, 107], w);
    };
    play(g, 'scribble', 0, pencil, '264 214');
  },
  dashboard(g) {
    window_(g);
    g.path('M36 57h76v174h-76z', 'var(--tint)');
    g.line([112, 56, 112, 232], { strokeWidth: 1.7 });
    [96, 88, 98, 84, 92].forEach((x, i) =>
      g.line([52, 82 + i * 24, x, 82 + i * 24], { strokeWidth: 2.4 }),
    );
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 76;
      play(
        g,
        'pulse',
        i * 0.25,
        () => g.rect(x, 74, 62, 40, i === 0 ? 'var(--star)' : null),
        `${x + 31} 94`,
      );
    }
    g.rect(130, 130, 140, 84, null);
    const trend = [
      [142, 200],
      [168, 176],
      [192, 188],
      [222, 154],
      [258, 144],
    ];
    play(g, 'write', 0.6, () =>
      g.put(generator.linearPath(trend, opt({ strokeWidth: 2.4 })), 'var(--accent)'),
    );
    for (let i = 0; i < 4; i++) {
      const y = 140 + i * 21;
      const done = i < 2 ? 'var(--accent)' : null;
      play(
        g,
        'pulse',
        1.2 + i * 0.2,
        () => g.circle(292, y, 10, { strokeWidth: 1.3 }, undefined, done),
        `292 ${y}`,
      );
      g.line([306, 140 + i * 21, 346, 140 + i * 21], { strokeWidth: 1.3 }, 'var(--stroke)');
    }
  },
  showcase(g) {
    window_(g);
    play(g, 'write', 0, () => {
      g.line([56, 86, 186, 86], { strokeWidth: 4 });
      g.line([56, 106, 170, 106], { strokeWidth: 4 });
    });
    [186, 178, 140].forEach((x, i) =>
      g.line([56, 130 + i * 14, x, 130 + i * 14], { strokeWidth: 1.3 }, 'var(--stroke)'),
    );
    play(
      g,
      'pulse',
      2,
      () => g.rect(56, 180, 74, 26, 'var(--accent)', { strokeWidth: 1.3 }),
      '93 193',
    );
    g.rect(212, 76, 132, 134, 'var(--tint)');
    const peaks = [
      [214, 190],
      [248, 140],
      [272, 166],
      [304, 120],
      [342, 176],
    ];
    play(g, 'write', 0.5, () => g.put(generator.linearPath(peaks, opt({ strokeWidth: 1.7 }))));
    play(g, 'rise', 1, () =>
      g.circle(316, 100, 20, { strokeWidth: 1.3 }, undefined, 'var(--star)'),
    );
  },
  shop(g) {
    window_(g);
    for (let i = 0; i < 3; i++) {
      const x = 54 + i * 100;
      g.rect(x, 74, 86, 82, 'var(--tint)');
      g.line([x + 4, 172, x + 60, 172], { strokeWidth: 2 });
      g.line([x + 4, 188, x + 38, 188], { strokeWidth: 1.3 }, 'var(--stroke)');
    }
    const shirt = 'M76 102l12 -10h18l12 10l-8 12l-6 -4v30h-26v-30l-6 4z';
    play(g, 'sway', 0, () => g.curve(shirt, { strokeWidth: 1.5, roughness: 0.7 }), '97 90');
    play(
      g,
      'spin',
      0.5,
      () => {
        g.circle(197, 116, 42, { strokeWidth: 1.5 });
        g.circle(197, 116, 16, { strokeWidth: 1.3 });
      },
      '197 116',
    );
    play(g, 'hop', 1, () => {
      g.rect(280, 100, 34, 40, 'var(--star)', { strokeWidth: 1.5 });
      g.curve('M314 108q16 2 14 14q-2 10 -14 10', { strokeWidth: 1.5, roughness: 0.6 });
    });
    play(
      g,
      'pulse',
      1.9,
      () => g.rect(286, 198, 60, 20, 'var(--accent)', { strokeWidth: 1.3 }),
      '316 208',
    );
  },
  cms(g) {
    window_(g);
    g.line([196, 56, 196, 232], { strokeWidth: 1.7 });
    for (let i = 0; i < 3; i++) g.rect(52, 76 + i * 48, 126, i === 2 ? 40 : 30, 'var(--bg)');
    g.line([62, 91, 130, 91], { strokeWidth: 2 });
    play(g, 'write', 0.7, () => g.line([62, 139, 150, 139], { strokeWidth: 2 }));
    play(g, 'write', 1.3, () => g.line([216, 84, 320, 84], { strokeWidth: 4 }));
    play(g, 'pulse', 1.8, () => g.rect(216, 102, 128, 58, 'var(--tint)'), '280 131');
    [342, 336, 290].forEach((x, i) =>
      g.line([216, 178 + i * 15, x, 178 + i * 15], { strokeWidth: 1.3 }, 'var(--stroke)'),
    );
    const cursor = () =>
      g.poly(
        [
          [158, 146],
          [158, 172],
          [165, 165],
          [170, 176],
          [175, 174],
          [170, 163],
          [180, 163],
          [158, 146],
        ],
        'var(--accent)',
        { strokeWidth: 1.2, roughness: 0.4 },
      );
    play(g, 'point', 0, cursor, '158 146');
  },
  analytics(g) {
    window_(g);
    g.line([54, 80, 130, 80], { strokeWidth: 3.5 });
    g.rect(54, 98, 176, 114, null);
    g.line([66, 200, 218, 200], { strokeWidth: 1.4 });
    [38, 62, 48, 80, 68].forEach((h, i) => {
      const x = 74 + i * 29;
      play(
        g,
        'grow',
        i * 0.15,
        () => g.rect(x, 200 - h, 18, h, i === 3 ? 'var(--star)' : 'var(--tint)'),
        `${x + 9} 200`,
      );
    });
    play(
      g,
      'spin',
      0.8,
      () => {
        g.circle(296, 118, 62, { strokeWidth: 1.6 }, undefined, 'var(--tint)');
        g.path('M296 118L296 87A31 31 0 0 1 322.800 133.500Z', 'var(--accent)');
        g.line([296, 118, 296, 87], { strokeWidth: 1.4 });
        g.line([296, 118, 322, 133], { strokeWidth: 1.4 });
        g.circle(296, 118, 24, { strokeWidth: 1.4 }, undefined, 'var(--card)');
      },
      '296 118',
    );
    play(g, 'write', 1.4, () =>
      [342, 330, 338].forEach((x, i) =>
        g.line([252, 172 + i * 18, x, 172 + i * 18], { strokeWidth: 1.6 }, 'var(--stroke)'),
      ),
    );
  },
  portfolio(g) {
    window_(g);
    play(g, 'write', 0, () => {
      g.line([56, 80, 176, 80], { strokeWidth: 4 });
      g.line([56, 98, 146, 98], { strokeWidth: 4 });
    });
    play(
      g,
      'pulse',
      1.8,
      () => g.rect(56, 114, 52, 18, 'var(--accent)', { strokeWidth: 1.3 }),
      '82 123',
    );
    play(g, 'rise', 0.5, () =>
      g.circle(300, 94, 30, { strokeWidth: 1.4 }, undefined, 'var(--star)'),
    );
    const far = [
      [38, 184],
      [92, 146],
      [138, 176],
      [204, 126],
      [262, 172],
      [312, 142],
      [362, 180],
    ];
    g.path(polygon([...far, [362, 200], [38, 200]]), 'var(--hill-2)');
    play(g, 'write', 0.6, () => g.put(generator.linearPath(far, opt({ strokeWidth: 1.6 }))));
    g.path('M38 198h324v32h-324z', 'var(--lake)');
    g.line([38, 198, 362, 198], { strokeWidth: 1.4 });
    const boat = () => {
      g.line([206, 206, 206, 166], { strokeWidth: 1.6, roughness: 0.5 });
      g.poly(
        [
          [209, 170],
          [209, 202],
          [230, 202],
          [209, 170],
        ],
        'var(--sail)',
        { strokeWidth: 1.2, roughness: 0.5 },
      );
      g.poly(
        [
          [182, 206],
          [234, 206],
          [225, 216],
          [191, 216],
          [182, 206],
        ],
        'var(--hill-4)',
        { strokeWidth: 1.2, roughness: 0.5 },
      );
    };
    play(g, 'sway', 0, boat, '208 212');
    for (const [x, y] of [
      [70, 212],
      [120, 221],
      [262, 214],
      [306, 222],
    ])
      g.line([x, y, x + 26, y], { strokeWidth: 1.2 });
  },
};

const window_ = (g) => {
  g.rect(36, 28, 328, 204, 'var(--card)', { strokeWidth: 1.7 });
  g.line([36, 56, 364, 56], { strokeWidth: 1.7 });
  for (const x of [52, 68, 84]) g.circle(x, 42, 8, { strokeWidth: 1.3 });
};

/* CSS outlines ----------------------------------------------------------- */

const uri = (svg) =>
  `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;

/** 9-slice frame for border-image: only the edges stretch, the wobble keeps its size. */
const frame = (color, s, options) => {
  seed = s;
  const g = new Drawing();
  g.rect(
    8,
    8,
    304,
    184,
    null,
    { strokeWidth: 1.4, roughness: 1.4, bowing: 0.5, ...options },
    color,
  );
  return uri(g.svg('0 0 320 200', ' width="320" height="200"'));
};

/** Filled button shape with uneven edges. */
const slab = (color) =>
  uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 72" width="240" height="72"><path fill="${color}" d="M8.6 7.2L120 9.1L231.4 6.8L232.8 36L231 65.3L112 63.4L7.1 65.2L8.8 36Z"/></svg>`,
  );

const mask = (w, h, s, draw, attrs = '') => {
  seed = s;
  const g = new Drawing();
  draw(g);
  return uri(g.svg(`0 0 ${w} ${h}`, attrs || ' preserveAspectRatio="none"'));
};
const roundRect = (w, h, r, o) =>
  `M${o + r} ${o}H${w - o - r}Q${w - o} ${o} ${w - o} ${o + r}V${h - o - r}Q${w - o} ${h - o} ${w - o - r} ${h - o}H${o + r}Q${o} ${h - o} ${o} ${h - o - r}V${o + r}Q${o} ${o} ${o + r} ${o}Z`;
const tile = (s, strokeWidth = 1.4) =>
  mask(68, 68, s, (g) =>
    g.curve(roundRect(68, 68, 14, 3), { strokeWidth, roughness: 0.7 }, '#000'),
  );

const crest = [
  [-10, 58],
  [120, 40],
  [240, 52],
  [380, 24],
  [520, 48],
  [700, 34],
  [860, 54],
  [1010, 30],
  [1160, 50],
  [1300, 28],
  [1450, 46],
];

const masks = {
  'tile-1': tile(11),
  'tile-2': tile(23),
  'tile-3': tile(37),
  'tile-on': tile(45, 2.4),
  circle: mask(52, 52, 51, (g) =>
    g.circle(26, 26, 47, { strokeWidth: 1.5, roughness: 0.8 }, '#000'),
  ),
  dot: mask(20, 20, 62, (g) =>
    g.circle(10, 10, 15, { strokeWidth: 1.8, roughness: 0.7 }, '#000', '#000'),
  ),
  'dot-empty': mask(20, 20, 64, (g) =>
    g.circle(10, 10, 15, { strokeWidth: 1.8, roughness: 0.7 }, '#000'),
  ),
  underline: mask(80, 8, 71, (g) =>
    g.put(
      generator.linearPath(
        [
          [2, 3],
          [32, 5],
          [78, 2],
        ],
        opt({ strokeWidth: 2.2, roughness: 0.9 }),
      ),
      '#000',
    ),
  ),
  'line-h': mask(400, 8, 81, (g) => g.line([2, 4, 398, 4], { strokeWidth: 1.6 }, '#000')),
  'line-v': mask(8, 200, 83, (g) => g.line([4, 2, 4, 198], { strokeWidth: 1.6 }, '#000')),
  dash: mask(12, 6, 85, (g) => g.line([0, 3, 11, 3], { strokeWidth: 2 }, '#000')),
  thumb: mask(132, 90, 91, (g) => g.rect(4, 4, 124, 82, null, {}, '#000')),
  'thumb-on': mask(132, 90, 93, (g) => g.rect(4, 4, 124, 82, null, { strokeWidth: 2.4 }, '#000')),
  crest: uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 90" preserveAspectRatio="none"><path d="${polygon([...crest, [1450, 91], [-10, 91]])}"/></svg>`,
  ),
};

/* Output ------------------------------------------------------------------ */

const css = await readFile('src/styles/tokens.css', 'utf8');
/** Reads "--name: light-dark(light, dark)" so that colours live in a single place. */
const token = (name, theme) => {
  const match = css.match(new RegExp(`--${name}: light-dark\\((#[0-9a-f]+), (#[0-9a-f]+)\\)`, 'i'));
  if (!match) throw new Error(`Unknown colour token: ${name}`);
  return match[theme === 'light' ? 1 : 2];
};
const paint = (svg, theme) => svg.replace(/var\(--([\w-]+)\)/g, (_, name) => token(name, theme));

await mkdir('src/drawings', { recursive: true });
await mkdir('public/assets/drawings', { recursive: true });
await writeFile('src/drawings/landscape.svg', `${landscape()}\n`);
for (const [name, draw] of Object.entries(sketches)) {
  seed = 121 + name.length;
  const g = new Drawing();
  draw(g);
  const svg = g.svg('0 0 400 260', ' width="400" height="260"');
  await writeFile(`src/drawings/${name}.svg`, `${svg}\n`);
  for (const theme of ['light', 'dark'])
    await writeFile(`public/assets/drawings/${name}-${theme}.svg`, `${paint(svg, theme)}\n`);
}

const frames = (theme) => {
  const stroke = token('stroke', theme);
  return Object.entries({
    'frame-1': frame(stroke, 101),
    'frame-2': frame(stroke, 107),
    'frame-3': frame(stroke, 113),
    'frame-accent': frame(token('accent', theme), 127, {
      strokeWidth: 1.6,
      roughness: 1.2,
      bowing: 0.8,
    }),
    'frame-ink': frame(token('ink-line', theme), 131, {
      strokeWidth: 1.6,
      roughness: 1.2,
      bowing: 0.8,
    }),
    slab: slab(token('accent', theme)),
  })
    .map(([name, value]) => `  --${name}: ${value};`)
    .join('\n');
};
await writeFile(
  'src/styles/sketch.css',
  `/* Generated by scripts/draw.mjs. Do not edit. */
:root {
${Object.entries(masks)
  .map(([name, value]) => `  --mask-${name}: ${value};`)
  .join('\n')}
${frames('light')}
}
:root[data-theme='dark'] {
${frames('dark')}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
${frames('dark').replace(/^/gm, '  ')}
  }
}
`,
);
