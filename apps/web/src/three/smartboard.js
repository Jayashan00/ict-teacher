// The smart board screen: a canvas drawn like a clean digital slide. Parts fade
// in as the lesson reaches them, and a ring marks what the teacher points at.
export const SW = 1600;
export const SH = 900;

const FONT = '"Bricolage Grotesque Variable", "Noto Sans Sinhala Variable", "Noto Sans Tamil Variable", system-ui, sans-serif';
const INK = '#16223F', CREAM = '#FDFBF5', GOLD = '#E39A1C', LINE = '#E4DAC5';
const BOX = { input: [290, 330], process: [800, 330], output: [1310, 330], storage: [800, 715] };
const BW = 370, BH = 180;

// where each part sits, for the pointing hand and the highlight ring: [x, y, width, height]
const AREA = {
  input: [290, 330, BW, BH], process: [800, 330, BW, BH], output: [1310, 330, BW, BH], storage: [800, 715, BW, 130],
  'list-input': [290, 530, 380, 190], 'list-output': [1310, 530, 380, 190], 'list-process': [800, 500, 440, 130], 'list-storage': [1210, 715, 420, 90]
};

export class SmartBoard {
  constructor(lesson) {
    this.canvas = Object.assign(document.createElement('canvas'), { width: SW, height: SH });
    this.c = this.canvas.getContext('2d');
    this.lesson = lesson;
    this.lang = 'en';
    this.reset();
  }
  reset() { this.alpha = {}; this.want = {}; this.pointer = null; this.step = 0; this.ring = 0; }
  setLang(lang) { this.lang = lang; }
  show(ids) { for (const id of ids) this.want[id] = 1; if (!ids.includes('cover')) this.want.cover = 0; }
  point(id) { this.pointer = id; }
  anchor(id) { const a = AREA[id]; return a ? [a[0] - a[2] / 2 + 30, a[1]] : null; }
  tr(o) { return o[this.lang] || o.en; }

  text(str, x, y, size, { weight = 700, color = INK, align = 'center', max = 0 } = {}) {
    const c = this.c;
    c.font = `${weight} ${size}px ${FONT}`;
    if (max) { const w = c.measureText(str).width; if (w > max) c.font = `${weight} ${Math.floor((size * max) / w)}px ${FONT}`; }
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
    c.fillText(str, x, y);
  }
  rr(x, y, w, h, r) { this.c.beginPath(); this.c.roundRect(x - w / 2, y - h / 2, w, h, r); }
  arrow(x1, y1, x2, y2, both) {
    const c = this.c, a = Math.atan2(y2 - y1, x2 - x1);
    c.strokeStyle = c.fillStyle = GOLD; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - 14 * Math.cos(a), y2 - 14 * Math.sin(a)); c.stroke();
    const head = (x, y, ang) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 30 * Math.cos(ang - 0.5), y - 30 * Math.sin(ang - 0.5)); c.lineTo(x - 30 * Math.cos(ang + 0.5), y - 30 * Math.sin(ang + 0.5)); c.closePath(); c.fill(); };
    head(x2, y2, a);
    if (both) head(x1, y1, a + Math.PI);
  }
  // draws one part with its fade-in (rises a little as it appears)
  part(id, draw) {
    const a = this.alpha[id] || 0;
    if (a <= 0.01) return;
    const c = this.c;
    c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 26);
    draw();
    c.restore();
  }
  box(id, dark) {
    const [x, y] = BOX[id], h = id === 'storage' ? 130 : BH, c = this.c;
    this.part(id, () => {
      c.shadowColor = 'rgba(22,34,63,.18)'; c.shadowBlur = 30; c.shadowOffsetY = 12;
      this.rr(x, y, BW, h, 30); c.fillStyle = dark ? INK : '#fff'; c.fill();
      c.shadowColor = 'transparent';
      c.lineWidth = 5; c.strokeStyle = dark ? GOLD : INK; c.stroke();
      this.text(this.tr(this.lesson.labels[id]), x, y + 2, 58, { color: dark ? CREAM : INK, max: BW - 50 });
    });
  }
  list(id, key, x, y, align = 'left') {
    const items = this.lesson.lists[key], c = this.c;
    this.part(id, () => {
      items.forEach((it, i) => {
        const yy = y + i * 58;
        if (align === 'left') { c.fillStyle = GOLD; c.beginPath(); c.arc(x - 150, yy, 9, 0, Math.PI * 2); c.fill(); this.text(this.tr(it), x - 126, yy, 38, { weight: 500, align: 'left', max: 300 }); }
        else this.text(this.tr(it), x, yy, i === 0 && key === 'process' ? 44 : 34, { weight: i === 0 ? 700 : 500, color: i === 0 && key === 'process' ? '#B87708' : INK, max: 420 });
      });
    });
  }

  // Advances the fades and redraws. `t` is the running time in seconds.
  update(dt, t, stepIndex, stepCount) {
    for (const id of Object.keys(this.want)) {
      const cur = this.alpha[id] || 0, goal = this.want[id];
      this.alpha[id] = Math.abs(goal - cur) < 0.01 ? goal : cur + (goal - cur) * Math.min(1, dt * 5);
    }
    const c = this.c, L = this.lesson;
    c.globalAlpha = 1; c.shadowColor = 'transparent';
    c.fillStyle = CREAM; c.fillRect(0, 0, SW, SH);
    c.fillStyle = LINE;
    for (let x = 40; x < SW; x += 40) for (let y = 130; y < 830; y += 40) c.fillRect(x, y, 2, 2);

    // header
    c.fillStyle = INK; c.fillRect(0, 0, SW, 104);
    this.text(this.tr(L.title), 48, 54, 46, { color: CREAM, align: 'left', max: 1100 });
    c.font = `700 30px ${FONT}`;
    const chip = this.tr(L.chip), cw = c.measureText(chip).width + 56;
    this.rr(SW - 48 - cw / 2, 52, cw, 54, 27); c.fillStyle = GOLD; c.fill();
    this.text(chip, SW - 48 - cw / 2, 54, 30, { color: '#2A1A00' });

    // diagram
    this.part('arrow-1', () => this.arrow(490, 330, 600, 330));
    this.part('arrow-2', () => this.arrow(1000, 330, 1110, 330));
    this.part('arrow-3', () => this.arrow(800, 580, 800, 636, true));
    this.box('input'); this.box('process', true); this.box('output'); this.box('storage');
    this.list('list-input', 'input', 290, 474);
    this.list('list-output', 'output', 1310, 474);
    this.list('list-process', 'process', 800, 462, 'center');
    this.list('list-storage', 'storage', 1210, 715, 'center');

    // closing step: every box lights up in turn
    const glow = this.alpha.glow || 0;
    if (glow > 0.01) ['input', 'process', 'output', 'storage'].forEach((id, i) => {
      const [x, y] = BOX[id], h = id === 'storage' ? 130 : BH;
      c.save(); c.globalAlpha = glow * (0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 - i * 0.9)));
      this.rr(x, y, BW + 26, h + 26, 40); c.lineWidth = 8; c.strokeStyle = GOLD; c.stroke(); c.restore();
    });

    // the ring around what the teacher is pointing at
    this.ring += ((this.pointer ? 1 : 0) - this.ring) * Math.min(1, dt * 6);
    if (this.pointer) this.lastArea = AREA[this.pointer];
    if (this.ring > 0.02 && this.lastArea) {
      const [x, y, w, h] = this.lastArea, pulse = 6 * Math.sin(t * 4);
      c.save(); c.globalAlpha = this.ring * 0.9; c.setLineDash([22, 14]); c.lineDashOffset = -t * 60;
      this.rr(x, y, w + 40 + pulse, h + 40 + pulse, 44); c.lineWidth = 6; c.strokeStyle = GOLD; c.stroke(); c.restore();
    }

    // system bar, like an interactive panel: home, back, pens, eraser, slide dots, wifi, clock
    const y0 = SH - 31;
    c.fillStyle = '#1B2130'; c.fillRect(0, SH - 62, SW, 62);
    c.strokeStyle = '#C9CFDB'; c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(44, y0 + 2); c.lineTo(60, y0 - 12); c.lineTo(76, y0 + 2); c.moveTo(49, y0 - 1); c.lineTo(49, y0 + 12); c.lineTo(71, y0 + 12); c.lineTo(71, y0 - 1); c.stroke();
    c.beginPath(); c.moveTo(128, y0 - 11); c.lineTo(114, y0); c.lineTo(128, y0 + 11); c.stroke();
    c.fillStyle = '#2B3346'; this.rr(300, y0, 250, 44, 22); c.fill();
    ['#FDFBF5', GOLD, '#E2606F', '#5FB0F0'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(206 + i * 42, y0, i === 1 ? 13 : 10, 0, Math.PI * 2); c.fill(); });
    c.strokeStyle = '#C9CFDB'; this.rr(392, y0, 34, 20, 5); c.stroke();
    for (let i = 0; i < stepCount; i++) { this.rr(SW / 2 - (stepCount - 1) * 22 + i * 44, y0, 30, 8, 4); c.fillStyle = i <= stepIndex ? GOLD : '#3A4358'; c.fill(); }
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(SW - 190, y0 + 12, 8 + i * 9, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); }
    c.fillStyle = '#C9CFDB'; c.beginPath(); c.arc(SW - 190, y0 + 12, 3.5, 0, Math.PI * 2); c.fill();
    const now = new Date();
    this.text(`${now.getHours()}.${String(now.getMinutes()).padStart(2, '0')}`, SW - 44, y0 + 1, 28, { weight: 600, color: '#E6EAF2', align: 'right' });

    // opening title card
    this.part('cover', () => {
      c.fillStyle = INK; c.fillRect(0, 0, SW, SH);
      c.strokeStyle = GOLD; c.lineWidth = 4; this.rr(SW / 2, SH / 2, SW - 120, SH - 120, 36); c.stroke();
      this.text(this.tr(L.chip), SW / 2, 330, 40, { color: GOLD });
      this.text(this.tr(L.title), SW / 2, 450, 96, { color: CREAM, max: SW - 260 });
      c.fillStyle = GOLD; this.rr(SW / 2, 560, 140, 8, 4); c.fill();
    });
  }
}
