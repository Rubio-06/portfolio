// Generates every hand-drawn asset of the site. Run "pnpm draw" after a change, then commit the result.
// - src/drawings/*.svg: inlined in the pages, coloured by the CSS variables of the theme.
// - public/assets/drawings/*.svg: same sketches as image files, one per theme.
// - public/assets/mail/*.png: pictures of the e-mails, which cannot show SVG.
// - src/styles/sketch.css: outlines of boxes, buttons and tiles, as CSS variables.
import { Buffer } from 'node:buffer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import rough from 'roughjs/bundled/rough.cjs.js';
import sharp from 'sharp';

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

const sun = (g, x, y, size) => {
  g.circle(x, y, size, { strokeWidth: 1.6 }, undefined, 'var(--star)');
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7 + 0.1;
    const r = size / 2 + 14;
    const q = r + (i % 2 ? 9 : 20);
    g.open('ray', ` data-odd="${i % 2}" data-origin="${x} ${y}"`);
    g.line([x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * q, y + Math.sin(a) * q], {
      strokeWidth: 1.6,
    });
    g.close();
  }
};

const bird = (g, x, y) => {
  g.open('bird').curve(`M${x} ${y}q10 -12 18 0q9 -12 18 0`, { strokeWidth: 1.5, roughness: 0.6 });
  g.close();
};

const twinkle = (g, x, y) => {
  g.open('twinkle');
  g.line([x - 6, y, x + 6, y], { strokeWidth: 1.2 }, 'var(--star)');
  g.line([x, y - 6, x, y + 6], { strokeWidth: 1.2 }, 'var(--star)');
  g.close();
};

const wave = (g, x, y, w) => {
  g.open('wave').curve(`M${x} ${y}q${w / 8} -5 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0`, {
    strokeWidth: 1.2,
    roughness: 0.5,
  });
  g.close();
};

const boat = (g, x, y) => {
  const at = (points) => points.map(([u, v]) => [x + u, y + v]);
  g.open('boat', ` data-origin="${x} ${y + 18}"`);
  g.line([x, y + 2, x, y - 86], { strokeWidth: 2.6, roughness: 0.4 });
  g.open('flag', ` data-origin="${x} ${y - 78}"`).poly(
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
  g.line([x - 36, y - 6, x + 50, y - 6], { strokeWidth: 1.8, roughness: 0.5 });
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
};

const landscape = () => {
  const g = new Drawing();
  seed = 41;
  g.open('layer sky', ' data-depth="0.3"').open('day');
  sun(g, 1160, 86, 104);
  for (const [x, y] of [
    [790, 60],
    [840, 84],
    [760, 96],
  ]) {
    bird(g, x, y);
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
    twinkle(g, x, y);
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
    wave(g, x, y, w);
  }
  g.close();

  boat(g, 700, 376);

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

/** Page not found: a 404 standing in the lake, the sun or the moon as its zero. */
const lost = () => {
  const g = new Drawing();
  seed = 700;
  const outline = (points) => `M${points.map((p) => p.join(' ')).join('L')}`;
  g.open('day');
  for (const [x, y] of [
    [1050, 90],
    [1100, 114],
    [1020, 126],
  ])
    bird(g, x, y);
  g.close().open('night');
  for (const [x, y] of [
    [140, 170],
    [300, 150],
    [560, 150],
    [1010, 60],
    [1120, 130],
    [1250, 80],
    [1340, 150],
  ])
    twinkle(g, x, y);
  g.close();

  const far = [
    [-20, 300],
    [120, 226],
    [220, 268],
    [380, 170],
    [500, 240],
    [640, 206],
    [780, 262],
    [930, 190],
    [1060, 250],
    [1220, 164],
    [1340, 236],
    [1460, 200],
  ];
  g.path(`${outline(far)}L1460 520L-20 520Z`, 'var(--hill-1)');
  g.open('ridge').put(generator.linearPath(far, opt()));
  g.close();
  for (const shadow of [
    [
      [380, 170],
      [500, 240],
      [506, 320],
      [424, 296],
    ],
    [
      [930, 190],
      [1060, 250],
      [1066, 330],
      [968, 300],
    ],
    [
      [1220, 164],
      [1340, 236],
      [1346, 320],
      [1262, 290],
    ],
  ])
    g.hatch(shadow);
  const near = [
    [-20, 366],
    [200, 330],
    [460, 356],
    [760, 372],
    [1080, 340],
    [1300, 362],
    [1460, 338],
  ];
  g.path(`${outline(near)}L1460 520L-20 520Z`, 'var(--hill-2)');
  g.put(generator.curve(near, opt()));

  g.open('rise').open('day');
  sun(g, 720, 300, 230);
  g.close().open('night');
  g.circle(720, 300, 230, { strokeWidth: 1.8 }, undefined, 'var(--star)');
  g.close().close();

  const four = (x, y, angle) => {
    const turn = (angle * Math.PI) / 180;
    const place = (points) =>
      points.map(([u, v]) => {
        const [dx, dy] = [u - 80, v - 230];
        return [
          x + 80 + dx * Math.cos(turn) - dy * Math.sin(turn),
          y + 230 + dx * Math.sin(turn) + dy * Math.cos(turn),
        ];
      });
    const outer = place([
      [94, 0],
      [134, 0],
      [134, 146],
      [166, 146],
      [166, 184],
      [134, 184],
      [134, 270],
      [92, 270],
      [92, 184],
      [0, 184],
      [0, 148],
      [94, 0],
    ]);
    const hole = place([
      [92, 66],
      [42, 146],
      [92, 146],
      [92, 66],
    ]);
    g.open('digit', ` data-origin="${x + 113} ${y + 240}"`);
    // The hole is drawn the other way round, so that it stays empty.
    g.path(`${outline(outer)}Z${outline(hole)}Z`, 'var(--accent)');
    g.put(generator.linearPath(outer, opt({ strokeWidth: 1.8, roughness: 1 })));
    g.put(generator.linearPath(hole, opt({ strokeWidth: 1.6, roughness: 0.9 })));
    g.close();
  };
  four(392, 168, -5);
  four(884, 172, 4);

  g.path('M-20 404L1460 404L1460 600L-20 600Z', 'var(--lake)');
  g.line([-20, 404, 1460, 404], {});
  for (const [x, y, w] of [
    [436, 416, 130],
    [640, 418, 160],
    [930, 417, 130],
    [460, 438, 70],
    [700, 440, 90],
    [990, 444, 70],
    [600, 470, 80],
    [830, 486, 60],
    [380, 486, 60],
  ])
    wave(g, x, y, w);

  // The way the boat has come, looking for its route. Its end is hidden on narrow screens.
  const dots =
    'fill="none" stroke="var(--ink-line)" stroke-width="2.2" stroke-dasharray="3 11" stroke-linecap="round"';
  g.body += `<path d="M300 486C420 452 500 506 600 488S690 430 760 462S800 520 700 508S820 472 930 482" ${dots}/>`;
  g.body += `<path class="wide-only" d="M944 482C990 483 1050 484 1086 472" ${dots}/>`;
  g.open('berth');
  boat(g, 1150, 456);
  g.close();

  g.path('M-20 440C100 420 210 440 330 520L400 600L-20 600Z', 'var(--hill-4)');
  g.path('M1460 446C1390 440 1320 470 1270 520L1210 600L1460 600Z', 'var(--hill-4)');
  for (const [x, y, h] of [
    [34, 440, 150],
    [92, 438, 108],
    [146, 446, 84],
    [198, 460, 64],
    [1404, 456, 120],
    [1352, 472, 84],
  ])
    pine(g, x, y, h);
  for (const [x, y] of [
    [64, 440],
    [120, 441],
    [172, 452],
    [232, 474],
    [1380, 464],
    [1326, 486],
  ])
    grass(g, x, y, 13);
  return g.svg('0 0 1440 600', ' preserveAspectRatio="xMidYMax slice"');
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
    g.rect(105, 40, 190, 180, 'var(--card)', w);
    play(g, 'write', 0, () => g.line([127, 72, 240, 72], { strokeWidth: 3.5 }));
    play(g, 'write', 0.4, () =>
      [271, 263, 273, 245, 269, 200].forEach((x, i) =>
        g.line([127, 98 + i * 18, x, 98 + i * 18], { strokeWidth: 1.3 }, 'var(--stroke)'),
      ),
    );
    // The tip rests on the paper, at the end of the last line.
    const pencil = () => {
      const at = (points) => points.map(([x, y]) => [204 + x, 187 + y]);
      g.poly(
        at([
          [4, -18],
          [68, -130],
          [84, -121],
          [20, -8],
          [0, 0],
          [4, -18],
        ]),
        'var(--star)',
        w,
      );
      g.line(
        at([
          [60, -116],
          [76, -107],
        ]).flat(),
        w,
      );
    };
    play(g, 'scribble', 0, pencil, '204 187');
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
  // A 3D software: a fox with its arms out, on the grid of the floor.
  shiro(g) {
    window_(g);
    g.path('M38 172h324v58h-324z', 'var(--tint)');
    const floor = { strokeWidth: 1.1, roughness: 0.5 };
    for (const y of [172, 184, 202]) g.line([38, y, 362, y], floor, 'var(--stroke)');
    for (const [x, end] of [
      [80, 40],
      [128, 92],
      [176, 164],
      [224, 236],
      [272, 308],
      [320, 360],
    ])
      g.line([x, 172, end, 230], floor, 'var(--stroke)');
    // The ring that turns the model.
    play(g, 'write', 0.2, () =>
      g.curve(
        'M128 208C128 190 272 190 272 208C272 226 128 226 128 208',
        { strokeWidth: 2.2, roughness: 0.6 },
        'var(--accent)',
      ),
    );
    const fur = 'var(--star)';
    const white = 'var(--sail)';
    const pen = { strokeWidth: 1.6, roughness: 0.5, bowing: 0.5 };
    const shape = (d, fill) => {
      g.path(d, fill);
      g.curve(d, pen);
    };
    shape('M183 170L181 208Q189 215 197 208L198 170Z', fur);
    shape('M202 170L203 208Q211 215 219 208L217 170Z', fur);
    const arms = {
      '186 140': 'M190 133Q166 134 140 126Q130 127 133 136Q158 149 188 150Z',
      '214 140': 'M210 133Q234 134 260 126Q270 127 267 136Q242 149 212 150Z',
    };
    for (const [origin, d] of Object.entries(arms))
      play(g, 'wave', 0.6, () => shape(d, fur), origin);
    shape('M186 128Q176 152 181 172Q200 184 219 172Q224 152 214 128Z', fur);
    shape('M192 128Q186 152 191 172Q200 176 209 172Q214 152 208 128Z', white);
    const head = () => {
      shape('M170 92L171 58Q184 66 192 80Z', fur);
      shape('M230 92L229 58Q216 66 208 80Z', fur);
      g.path('M175 82L176 67Q182 72 186 80Z', white);
      g.path('M225 82L224 67Q218 72 214 80Z', white);
      shape('M168 98Q172 76 200 76Q228 76 232 98Q232 118 200 132Q168 118 168 98Z', fur);
      g.path('M170 106Q186 104 200 114Q214 104 230 106Q226 122 200 131Q174 122 170 106Z', white);
      play(
        g,
        'blink',
        0,
        () => {
          for (const x of [186, 214])
            g.circle(x, 99, 6, { strokeWidth: 1.4, roughness: 0.3 }, undefined, 'var(--trunk)');
        },
        '200 99',
      );
      g.poly(
        [
          [196, 111],
          [204, 111],
          [200, 116],
          [196, 111],
        ],
        'var(--ink-line)',
        { strokeWidth: 1.6, roughness: 0.3 },
      );
    };
    play(g, 'sway', 0, head, '200 130');
    const cursor = () =>
      g.poly(
        [
          [274, 152],
          [274, 178],
          [281, 171],
          [286, 182],
          [291, 180],
          [286, 169],
          [296, 169],
          [274, 152],
        ],
        'var(--card)',
        { strokeWidth: 1.4, roughness: 0.4 },
      );
    play(g, 'point', 0, cursor, '274 152');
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

/** Sketches of the interface: only inlined in the pages, never used as image files. */
const scenes = {
  // Message sent: a paper plane leaves the envelope.
  sent(g) {
    const w = { strokeWidth: 1.7 };
    g.poly(
      [
        [62, 142],
        [142, 92],
        [222, 142],
        [62, 142],
      ],
      'var(--hill-1)',
      w,
    );
    g.rect(62, 142, 160, 90, 'var(--card)', w);
    g.line([62, 142, 142, 196], w);
    g.line([222, 142, 142, 196], w);
    g.line([62, 232, 118, 181], { strokeWidth: 1.3 }, 'var(--stroke)');
    g.line([222, 232, 166, 181], { strokeWidth: 1.3 }, 'var(--stroke)');
    play(g, 'write', 0.3, () => {
      // Dashes along a curve, from the envelope to the plane.
      const P = [
        [196, 96],
        [206, 40],
        [244, 150],
        [276, 106],
      ];
      const point = (k) => {
        const u = 1 - k;
        return [0, 1].map(
          (i) =>
            u ** 3 * P[0][i] + 3 * u * u * k * P[1][i] + 3 * u * k * k * P[2][i] + k ** 3 * P[3][i],
        );
      };
      for (let i = 0; i < 7; i++)
        g.line([...point(i / 7), ...point((i + 0.55) / 7)], { strokeWidth: 1.6, roughness: 0.4 });
    });
    const plane = () => {
      const nose = [356, 40];
      const thin = { strokeWidth: 1.6, roughness: 0.7 };
      g.poly(
        [
          [292, 98],
          [298, 132],
          [312, 110],
          [292, 98],
        ],
        'var(--hill-2)',
        thin,
      );
      g.poly([nose, [292, 98], [334, 122], nose], 'var(--star)', thin);
      g.poly([nose, [250, 78], [292, 98], nose], 'var(--sail)', thin);
    };
    play(g, 'fly', 0, plane, '300 90');
  },
  // Empty search: a magnifying glass over an empty box.
  nothing(g) {
    const w = { strokeWidth: 1.7 };
    g.poly(
      [
        [126, 158],
        [154, 134],
        [246, 134],
        [274, 158],
        [126, 158],
      ],
      'var(--hill-3)',
      w,
    );
    g.poly(
      [
        [126, 158],
        [154, 134],
        [116, 116],
        [84, 140],
        [126, 158],
      ],
      'var(--hill-1)',
      w,
    );
    g.poly(
      [
        [274, 158],
        [246, 134],
        [284, 116],
        [316, 140],
        [274, 158],
      ],
      'var(--hill-1)',
      w,
    );
    g.poly(
      [
        [126, 158],
        [274, 158],
        [266, 234],
        [134, 234],
        [126, 158],
      ],
      'var(--card)',
      w,
    );
    g.line([148, 214, 176, 214], { strokeWidth: 2.4 });
    g.line([148, 223, 166, 223], { strokeWidth: 1.3 }, 'var(--stroke)');
    const glass = () => {
      g.line([222, 88, 258, 120], { strokeWidth: 7, roughness: 0.5 });
      g.circle(198, 66, 68, { strokeWidth: 2.4 }, undefined, 'var(--sail)');
    };
    play(
      g,
      'sway',
      0,
      () => {
        glass();
        g.curve('M188 58q0 -11 11 -11q11 0 11 10q0 7 -7 10q-4 2 -4 8', {
          strokeWidth: 2.6,
          roughness: 0.4,
        });
        g.circle(199, 84, 3, { strokeWidth: 2, roughness: 0.3 }, undefined, 'var(--ink-line)');
      },
      '240 130',
    );
  },
};

/** A letter coming out of its envelope, for the e-mail of a new message. */
const letter = (g) => {
  const w = { strokeWidth: 1.7 };
  g.poly(
    [
      [104, 134],
      [200, 72],
      [296, 134],
      [104, 134],
    ],
    'var(--hill-1)',
    w,
  );
  g.rect(128, 38, 144, 150, 'var(--sail)', w);
  g.line([146, 64, 214, 64], { strokeWidth: 3.5 });
  [252, 244, 254, 226].forEach((x, i) =>
    g.line([146, 84 + i * 16, x, 84 + i * 16], { strokeWidth: 1.3 }, 'var(--stroke)'),
  );
  g.poly(
    [
      [104, 134],
      [200, 196],
      [296, 134],
      [296, 234],
      [104, 234],
      [104, 134],
    ],
    'var(--card)',
    w,
  );
  g.line([104, 234, 172, 179], { strokeWidth: 1.3 }, 'var(--stroke)');
  g.line([296, 234, 228, 179], { strokeWidth: 1.3 }, 'var(--stroke)');
  g.circle(274, 44, 30, { strokeWidth: 1.7 }, undefined, 'var(--star)');
  g.line([274, 36, 274, 46], { strokeWidth: 2.8, roughness: 0.3 });
  g.line([274, 52, 274, 52.5], { strokeWidth: 3, roughness: 0.2 });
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
/** Brown paper of the dark theme: a few colours replace those of the light theme. */
const paper = css.slice(css.indexOf('/* Brown paper'));
const paperToken = (name) =>
  paper.match(new RegExp(`--${name}: (#[0-9a-f]+);`, 'i'))?.[1] ?? token(name, 'light');
const paint = (svg, theme) => svg.replace(/var\(--([\w-]+)\)/g, (_, name) => token(name, theme));

await mkdir('src/drawings', { recursive: true });
await mkdir('public/assets/drawings', { recursive: true });
await writeFile('src/drawings/landscape.svg', `${landscape()}\n`);
await writeFile('src/drawings/lost.svg', `${lost()}\n`);
for (const [name, draw] of Object.entries(sketches)) {
  seed = 121 + name.length;
  const g = new Drawing();
  draw(g);
  const svg = g.svg('0 0 400 260', ' width="400" height="260"');
  await writeFile(`src/drawings/${name}.svg`, `${svg}\n`);
  const files = {
    light: paint(svg, 'light'),
    dark: svg.replace(/var\(--([\w-]+)\)/g, (_, colour) => paperToken(colour)),
  };
  for (const [theme, file] of Object.entries(files))
    await writeFile(`public/assets/drawings/${name}-${theme}.svg`, `${file}\n`);
}
for (const [name, draw] of Object.entries(scenes)) {
  seed = 201 + name.length;
  const g = new Drawing();
  draw(g);
  await writeFile(
    `src/drawings/${name}.svg`,
    `${g.svg('0 0 400 260', ' width="400" height="260"')}\n`,
  );
}

await mkdir('public/assets/mail', { recursive: true });
/** Opaque pictures, twice their size on screen: some mail apps darken what is behind them. */
const picture = async (name, svg, background, width) =>
  sharp(Buffer.from(paint(svg, 'light')), { density: 288 })
    .resize({ width })
    .flatten({ background: token(background, 'light') })
    .png({ palette: true, colours: 128 })
    .toFile(`public/assets/mail/${name}.png`);
for (const [name, draw] of Object.entries({ sent: scenes.sent, letter })) {
  seed = 201 + name.length;
  const g = new Drawing();
  draw(g);
  await picture(name, g.svg('30 20 340 226', ' width="340" height="226"'), 'card', 680);
}
await picture(
  'crest',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 90" width="1440" height="90"><path fill="var(--foot)" d="${polygon([...crest, [1450, 91], [-10, 91]])}"/></svg>`,
  'bg',
  1200,
);

/**
 * Mail apps cannot load the font of the site: the titles of the e-mails are pictures too.
 * The font is the bold Latin part of Shantell Sans (SIL Open Font License), as a TTF for sharp.
 */
const titles = {
  'title-new': ['Nouveau message', 'ink', 'card', 25],
  'title-fr': ['Message bien reçu', 'ink', 'card', 25],
  'title-en': ['Message received', 'ink', 'card', 25],
  brand: ['Rubio Abela', 'ink', 'bg', 18],
  'brand-foot': ['Rubio Abela', 'foot-text', 'foot', 16],
};
const sizes = {};
for (const [name, [words, color, background, size]] of Object.entries(titles)) {
  const { width, height } = await sharp({
    text: {
      text: `<span foreground="${token(color, 'light')}">${words}</span>`,
      font: `Shantell Mail ${size}`,
      fontfile: 'scripts/fonts/shantell-sans-bold.ttf',
      dpi: 192,
      rgba: true,
    },
  })
    .flatten({ background: token(background, 'light') })
    .png({ palette: true })
    .toFile(`public/assets/mail/${name}.png`);
  sizes[name] = [Math.round(width / 2), Math.round(height / 2)];
}
await writeFile('src/lib/mail-titles.json', JSON.stringify(sizes));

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
    'frame-foot': frame(token('foot-muted', theme), 127, {
      strokeWidth: 1.6,
      roughness: 1.2,
      bowing: 0.8,
    }),
    'frame-error': frame(token('error', theme), 127, {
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
`,
);
