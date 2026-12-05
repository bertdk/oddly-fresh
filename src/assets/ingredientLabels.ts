import {IngredientId} from '../game/types';

export type LabelIconKey = 'flour' | 'sauce' | 'cheese' | 'meat' | 'sausage';

export const LABEL_INK = '#2A1A14';
export const LABEL_CREAM = '#F6EBD0';

export const LABEL_STRIPE_COLORS: Record<LabelIconKey, string> = {
  flour: '#D9823A',
  sauce: '#D63A2F',
  cheese: '#F5C542',
  meat: '#C0532A',
  sausage: '#E0703F',
};

const PW = 20;
const PH = 20;
const SHEAR = 9;
const FH = PH + SHEAR;

export function ingredientIdToLabelKey(id: IngredientId): LabelIconKey {
  return id === 'dough' ? 'flour' : id;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function rect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
): void {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

function disc(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  col: string,
): void {
  c.fillStyle = col;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r + r * 0.4) {
        c.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}

function inPoly(pts: Array<[number, number]>, px: number, py: number): boolean {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      ins = !ins;
    }
  }
  return ins;
}

function poly(
  c: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  col: string,
  ox = 0,
  oy = 0,
): void {
  c.fillStyle = col;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (inPoly(pts, x + 0.5 - ox, y + 0.5 - oy)) {
        c.fillRect(x, y, 1, 1);
      }
    }
  }
}

function polyOutline(c: CanvasRenderingContext2D, pts: Array<[number, number]>): void {
  const offsets: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  for (const [dx, dy] of offsets) {
    poly(c, pts, LABEL_INK, dx, dy);
  }
}

function mapSprite(
  c: CanvasRenderingContext2D,
  rows: string[],
  pal: Record<string, string>,
): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (col) {
        rect(c, x, y, 1, 1, col);
      }
    }
  });
}

function drawFlourIcon(c: CanvasRenderingContext2D): void {
  mapSprite(
    c,
    [
      '................',
      '.....KKKKKK.....',
      '....KWWWWWGK....',
      '...KKWWWWWGGKK..',
      '..KEEEEEEEEEEK..',
      '.KLLEEEEEEEEEDK.',
      '.KDDDDDDDDDDDDK.',
      'KLOOOOOOOOOOODDK',
      'KLOOOOOOOOOOODDK',
      'KLOOOOOOOOOOODDK',
      'KLOOOOOOOOOOODDK',
      'KLOOOOOOOOOOODDK',
      'KOOOOOOOOOOOODDK',
      '.KDDDDDDDDDDDDK.',
      '..KKKKKKKKKKKK..',
    ],
    {
      K: LABEL_INK,
      W: '#F4F4EE',
      G: '#C9CCD2',
      E: '#E8A25C',
      L: '#EDA05A',
      O: '#D9823A',
      D: '#B86A30',
    },
  );
  rect(c, 5, 9, 1, 4, '#F4F4EE');
  for (const [x, y] of [
    [4, 9],
    [6, 9],
    [4, 10],
    [6, 10],
    [5, 8],
  ]) {
    rect(c, x, y, 1, 1, '#F4F4EE');
  }
  rect(c, 8, 10, 4, 1, '#F4F4EE');
  rect(c, 9, 9, 2, 1, '#F4F4EE');
  rect(c, 9, 11, 2, 1, '#F4F4EE');
}

function drawSauceIcon(c: CanvasRenderingContext2D): void {
  c.save();
  c.translate(0, -1);
  disc(c, 8, 9, 6, LABEL_INK);
  disc(c, 8, 9, 5, '#D63A2F');
  rect(c, 10, 11, 3, 2, '#A8281F');
  rect(c, 4, 7, 2, 2, '#F27A6B');
  rect(c, 7, 2, 2, 2, LABEL_INK);
  rect(c, 4, 3, 8, 1, LABEL_INK);
  rect(c, 5, 4, 6, 1, LABEL_INK);
  rect(c, 5, 3, 6, 1, '#3E8E41');
  rect(c, 6, 4, 4, 1, '#2F6F33');
  rect(c, 7, 2, 2, 1, '#3E8E41');
  c.restore();
}

function drawCheeseIcon(c: CanvasRenderingContext2D): void {
  const sil: Array<[number, number]> = [
    [1, 13],
    [7, 2],
    [14, 5],
    [14, 10],
  ];
  polyOutline(c, sil);
  poly(c, sil, '#F5B52E');
  poly(
    c,
    [
      [7, 2],
      [14, 5],
      [14, 7],
      [4, 8],
    ],
    '#FBE08A',
  );
  poly(
    c,
    [
      [1, 13],
      [14, 10],
      [14, 9],
      [3, 11.5],
    ],
    '#D9921E',
  );
  for (const [x, y, w, h] of [
    [5, 10, 2, 2],
    [9, 9, 3, 2],
    [12, 8, 1, 2],
  ]) {
    rect(c, x, y, w, h, '#DC7F1C');
  }
  rect(c, 9, 4, 2, 1, '#F0C95A');
  rect(c, 6, 6, 2, 1, '#F0C95A');
}

function drawMeatIcon(c: CanvasRenderingContext2D): void {
  const ell = (cx: number, cy: number, a: number, b: number, col: string) => {
    c.fillStyle = col;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if ((dx / a) ** 2 + (dy / b) ** 2 <= 1) {
          c.fillRect(x, y, 1, 1);
        }
      }
    }
  };
  const bone: Array<[number, number]> = [
    [1.2, 6.4],
    [2.4, 5.8],
    [3.4, 6.6],
    [5.4, 7.2],
    [5.4, 9.8],
    [3.4, 10.4],
    [2.4, 11.2],
    [1.2, 10.6],
    [1, 8.5],
  ];
  polyOutline(c, bone);
  poly(c, bone, '#F6E3C0');
  poly(
    c,
    [
      [1.2, 9.6],
      [5.4, 9.2],
      [5.4, 9.8],
      [3.4, 10.4],
      [2.4, 11.2],
      [1.2, 10.6],
    ],
    '#E0B88A',
  );
  rect(c, 2, 7, 1, 1, '#FFF6E2');

  const body: Array<[number, number]> = [
    [5, 7.3],
    [6.5, 5.5],
    [8.5, 4.3],
    [11, 3.8],
    [13.5, 4.4],
    [13.5, 11.6],
    [11, 12.2],
    [8.5, 11.7],
    [6.5, 10.2],
    [5, 9.5],
  ];
  polyOutline(c, body);
  poly(c, body, '#B5481F');
  poly(
    c,
    [
      [6.5, 5.5],
      [8.5, 4.3],
      [11, 3.8],
      [13.5, 4.4],
      [13.5, 6],
      [9, 6.4],
      [5.5, 7.2],
    ],
    '#D9742A',
  );
  rect(c, 8, 5, 3, 1, '#E8A23A');
  poly(
    c,
    [
      [6.5, 10.2],
      [8.5, 11.7],
      [11, 12.2],
      [13.5, 11.6],
      [13.5, 10.4],
      [9, 10.6],
      [5.5, 9.6],
    ],
    '#8A3318',
  );
  rect(c, 7, 11, 1, 1, '#9C3C1C');
  rect(c, 9, 11, 1, 1, '#9C3C1C');

  ell(13, 8, 3.3, 5.2, LABEL_INK);
  ell(13, 8, 2.3, 4.2, '#F2C896');
  ell(13, 8, 1.5, 3.4, '#E8505E');
  rect(c, 12, 5, 1, 2, '#B8303F');
  rect(c, 14, 6, 1, 1, '#B8303F');
  rect(c, 12, 9, 1, 2, '#B8303F');
  rect(c, 14, 9, 1, 1, '#B8303F');
  rect(c, 13, 7, 1, 2, '#F2C896');
}

function drawSausageIcon(c: CanvasRenderingContext2D): void {
  const sp = (t: number): [number, number] => [
    3.9 + 8.2 * t,
    7.0 + 2.0 * Math.pow(Math.sin(Math.PI * Math.min(Math.max(t, 0), 1)), 0.6),
  ];
  const S: Array<[number, number]> = [];
  const T: Array<[number, number]> = [];
  for (let t = 0; t <= 1.0001; t += 0.01) {
    const a = sp(t);
    const b = sp(t + 0.01);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy);
    S.push(a);
    T.push([dx / l, dy / l]);
  }
  const near = (px: number, py: number): [number, number] => {
    let bi = 0;
    let d = 1e9;
    S.forEach((q, i) => {
      const e = Math.hypot(px - q[0], py - q[1]);
      if (e < d) {
        d = e;
        bi = i;
      }
    });
    return [bi, d];
  };

  mapSprite(
    c,
    ['', '', '', '', 'K...............', 'KTK.............', '.K..............'],
    {K: LABEL_INK, T: '#E0703F'},
  );
  mapSprite(
    c,
    ['', '', '', '', '...............K', '.............KTK', '..............K.'],
    {K: LABEL_INK, T: '#E0703F'},
  );

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const [, d] = near(x + 0.5, y + 0.5);
      if (d < 3.1) {
        c.fillStyle = LABEL_INK;
        c.fillRect(x, y, 1, 1);
      }
    }
  }

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const [i, d] = near(x + 0.5, y + 0.5);
      if (d < 2.2) {
        const q = S[i];
        const tg = T[i];
        const k = (x + 0.5 - q[0]) * tg[1] - (y + 0.5 - q[1]) * tg[0];
        c.fillStyle = k > 1.3 ? '#F5A07F' : k > 0.4 ? '#E8683F' : k > -0.7 ? '#C9472F' : '#8E3A2E';
        c.fillRect(x, y, 1, 1);
      }
    }
  }

  for (const t of [0.25, 0.5, 0.75]) {
    const q = sp(t);
    const a = sp(t + 0.01);
    const dx = a[0] - q[0];
    const dy = a[1] - q[1];
    const l = Math.hypot(dx, dy);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const [, d] = near(x + 0.5, y + 0.5);
        const rx = x + 0.5 - q[0];
        const ry = y + 0.5 - q[1];
        const along = (rx * dx + ry * dy) / l;
        const up = (rx * dy - ry * dx) / l;
        if (d < 2.2 && Math.abs(along) < 0.55 && up > 0.7) {
          c.fillStyle = '#6A2A20';
          c.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

const ICON_DRAWERS: Record<LabelIconKey, (c: CanvasRenderingContext2D) => void> = {
  flour: drawFlourIcon,
  sauce: drawSauceIcon,
  cheese: drawCheeseIcon,
  meat: drawMeatIcon,
  sausage: drawSausageIcon,
};

const iconCanvasCache = new Map<LabelIconKey, HTMLCanvasElement>();
const placardCache = new Map<string, HTMLCanvasElement>();
const iconDataUrlCache = new Map<LabelIconKey, string>();

export function createLabelIconCanvas(key: LabelIconKey): HTMLCanvasElement {
  const cached = iconCanvasCache.get(key);
  if (cached) return cached;
  const [cv, ctx] = makeCanvas(16, 16);
  ICON_DRAWERS[key](ctx);
  iconCanvasCache.set(key, cv);
  return cv;
}

export function createPlacardCanvas(key: LabelIconKey): HTMLCanvasElement {
  const [cv, c] = makeCanvas(PW, PH);
  rect(c, 0, 0, PW, PH, LABEL_INK);
  rect(c, 1, 1, PW - 2, PH - 2, LABEL_CREAM);
  rect(c, 1, 17, PW - 2, 2, LABEL_STRIPE_COLORS[key]);
  for (const [x, y] of [
    [0, 0],
    [19, 0],
    [0, 19],
    [19, 19],
  ]) {
    c.clearRect(x, y, 1, 1);
  }
  c.drawImage(createLabelIconCanvas(key), 2, 1);
  return cv;
}

export function createShearedPlacardCanvas(
  key: LabelIconKey,
  face: 'left' | 'right' | 'flat',
): HTMLCanvasElement {
  const cacheKey = `${key}_${face}`;
  const cached = placardCache.get(cacheKey);
  if (cached) return cached;

  const src = createPlacardCanvas(key);
  const [cv, c] = makeCanvas(PW, FH);
  if (face === 'flat') {
    c.drawImage(src, 0, Math.floor(SHEAR / 2));
  } else {
    for (let x = 0; x < PW; x++) {
      const d = face === 'left' ? Math.floor(x / 2) : SHEAR - Math.floor(x / 2);
      c.drawImage(src, x, 0, 1, PH, x, d, 1, PH);
    }
  }
  placardCache.set(cacheKey, cv);
  return cv;
}

export function getLabelIconDataUrl(key: LabelIconKey): string {
  const cached = iconDataUrlCache.get(key);
  if (cached) return cached;
  const url = createLabelIconCanvas(key).toDataURL('image/png');
  iconDataUrlCache.set(key, url);
  return url;
}
