/* ==========================================================================
   NOMAN — script.js

   ÍNDICE
   01. Preparação
   02. Símbolos (desenhos usados nos serviços e diferenciais)
   03. Mundo 3D (formas, cores e motor das partículas)
   04. Abertura em 3D e voz do visitante (microfone)
   05. Entrada do hero
   06. Navegação
   07. Cursor e botões
   08. Animações de rolagem
   09. Formulário
   ========================================================================== */

/* 01. PREPARAÇÃO =========================================================== */
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const touchScreen = window.matchMedia("(pointer: coarse)").matches;
const isNarrow = () => window.innerWidth <= 900; // o mesmo limite usado no style.css

// Sem GSAP (CDN fora do ar) ou com movimento reduzido, o site aparece completo e estático.
const canAnimate = Boolean(window.gsap && window.ScrollTrigger && window.SplitText) && !reducedMotion;
if (canAnimate) gsap.registerPlugin(ScrollTrigger, SplitText);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value) => { const v = clamp(value); return v * v * (3 - 2 * v); };
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Decodifica um texto: os caracteres passam de pontos a letras, da esquerda para a direita.
function decode(element, duration = .9, text = element.textContent) {
  const noise = "•·+/01×–";
  const state = { p: 0 };
  element._decode?.kill();
  element._decode = gsap.to(state, {
    p: 1, duration, ease: "power1.inOut",
    onUpdate: () => {
      const edge = state.p * (text.length + 6);
      element.textContent = [...text].map((char, i) => {
        if (char === " " || i < edge - 6) return char;
        return i < edge ? noise[Math.floor(Math.random() * noise.length)] : "·";
      }).join("");
    },
    onComplete: () => { element.textContent = text; }
  });
}

$("#year").textContent = new Date().getFullYear();


/* 02. SÍMBOLOS EM MATRIZ DE PONTOS =========================================
   Cada símbolo é desenhado em uma área de 100 x 100 e convertido em pontos.
   Para criar outro: adicione uma função aqui e use o nome no data-glyph. */
const poly = (c, points) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); };
const erase = (c, draw) => { c.globalCompositeOperation = "destination-out"; draw(); c.globalCompositeOperation = "source-over"; };

const GLYPHS = {
  aspas(c) {
    [28, 72].forEach((x) => {
      c.beginPath(); c.arc(x, 34, 17, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + 17, 34); c.quadraticCurveTo(x + 18, 70, x - 12, 84); c.lineTo(x - 16, 77);
      c.quadraticCurveTo(x + 3, 66, x + 2, 48); c.lineTo(x, 34); c.closePath(); c.fill();
    });
  },
  // Monograma N com o ponto
  identidade(c) {
    c.lineWidth = 12; c.lineJoin = "miter";
    c.beginPath(); c.moveTo(22, 80); c.lineTo(22, 24); c.lineTo(62, 76); c.lineTo(62, 20); c.stroke();
    disc(c, 83, 74, 8); c.fill();
  },
  // Balão de conversa
  social(c) {
    c.beginPath(); c.roundRect(10, 16, 80, 54, 16); c.fill();
    poly(c, [[24, 64], [50, 64], [24, 90]]); c.fill();
    erase(c, () => [31, 50, 69].forEach((x) => { disc(c, x, 43, 5.6); c.fill(); }));
  },
  // Megafone
  campanhas(c) {
    poly(c, [[10, 40], [32, 40], [62, 18], [62, 82], [32, 60], [10, 60]]); c.fill();
    poly(c, [[20, 64], [33, 64], [38, 86], [25, 86]]); c.fill();
    c.lineWidth = 7;
    c.beginPath(); c.arc(60, 50, 17, -.8, .8); c.stroke();
    c.beginPath(); c.arc(60, 50, 32, -.75, .75); c.stroke();
  },
  // Curva com alças de edição
  design(c) {
    c.lineWidth = 8;
    c.beginPath(); c.moveTo(16, 78); c.bezierCurveTo(20, 8, 80, 8, 84, 78); c.stroke();
    c.lineWidth = 3.6; c.beginPath(); c.moveTo(16, 24); c.lineTo(84, 24); c.stroke();
    [[8, 70], [76, 70], [42, 16]].forEach(([x, y]) => c.fillRect(x, y, 16, 16));
    disc(c, 14, 24, 6); c.fill(); disc(c, 86, 24, 6); c.fill();
  },
  // Alvo
  estrategia(c) {
    c.lineWidth = 7.5;
    disc(c, 50, 50, 39); c.stroke(); disc(c, 50, 50, 23); c.stroke(); disc(c, 50, 50, 9); c.fill();
  },
  // Janela com cursor
  digital(c) {
    c.lineWidth = 6.5; c.beginPath(); c.roundRect(10, 16, 78, 60, 8); c.stroke();
    c.fillRect(10, 16, 78, 15);
    const arrow = [[46, 42], [46, 88], [57, 77], [65, 94], [74, 90], [66, 73], [81, 72]];
    erase(c, () => { poly(c, arrow); c.fill(); c.lineWidth = 9; c.stroke(); });
    poly(c, arrow); c.fill();
  },
  // Seta que sobe
  direcao(c) {
    c.lineWidth = 13;
    c.beginPath(); c.moveTo(18, 82); c.lineTo(76, 24); c.stroke();
    c.beginPath(); c.moveTo(34, 20); c.lineTo(80, 20); c.lineTo(80, 66); c.stroke();
  },
  // Faísca
  faisca(c) {
    const star = (x, y, r) => {
      c.beginPath(); c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); c.lineWidth = 5; c.stroke();
    };
    star(42, 56, 38); star(82, 18, 13);
  },
  // Dois círculos que se encontram
  proximidade(c) {
    c.lineWidth = 7; disc(c, 35, 50, 27); c.stroke(); disc(c, 65, 50, 27); c.stroke();
    c.save(); disc(c, 35, 50, 27); c.clip(); disc(c, 65, 50, 27); c.fill(); c.restore();
  }
};

class DotGlyph {
  static cache = {};

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.n = Number(canvas.dataset.grid);
    this.on = hexToRgb(canvas.dataset.on || "#efaebf");
    this.off = hexToRgb(canvas.dataset.off || "#4c6a57");
    const total = this.n * this.n;
    this.value = new Float32Array(total);
    this.from = new Float32Array(total);
    this.target = new Float32Array(total);
    this.delay = new Float32Array(total);
    this.lift = new Float32Array(total);
    this.pointer = { x: -9, y: -9, power: 0, target: 0 };
    this.changedAt = -1e6;
    this.visible = false;

    new ResizeObserver(() => this.resize()).observe(canvas);
    if (reducedMotion) { this.set(canvas.dataset.glyph, true); this.resize(); return; }

    // O símbolo se forma quando o painel entra na tela; fora dela, a animação pausa.
    new IntersectionObserver(([entry]) => {
      const wasVisible = this.visible;
      this.visible = entry.isIntersecting;
      if (this.visible && !wasVisible) {
        if (!this.current) this.set(canvas.dataset.glyph);
        requestAnimationFrame((t) => this.loop(t));
      }
    }, { threshold: .35 }).observe(canvas);

    canvas.addEventListener("pointermove", (event) => {
      const box = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - box.left) / box.width) * this.n;
      this.pointer.y = ((event.clientY - box.top) / box.height) * this.n;
      this.pointer.target = 1;
    });
    canvas.addEventListener("pointerleave", () => { this.pointer.target = 0; });
  }

  // Converte o desenho vetorial em uma intensidade de 0 a 1 por ponto.
  sample(name) {
    const key = `${name}-${this.n}`;
    if (DotGlyph.cache[key]) return DotGlyph.cache[key];
    const step = 6, size = this.n * step;
    const buffer = document.createElement("canvas");
    buffer.width = buffer.height = size;
    const c = buffer.getContext("2d", { willReadFrequently: true });
    c.scale(size / 100, size / 100);
    GLYPHS[name](c);
    const pixels = c.getImageData(0, 0, size, size).data;
    const result = new Float32Array(this.n * this.n);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        result[Math.floor(y / step) * this.n + Math.floor(x / step)] += pixels[(y * size + x) * 4 + 3] / 255 / (step * step);
      }
    }
    return (DotGlyph.cache[key] = result);
  }

  set(name, instant = false) {
    if (name === this.current) return;
    this.current = name;
    this.from.set(this.value);
    this.target = this.sample(name);
    // A troca nasce em um canto aleatório e atravessa a matriz como uma onda.
    const ox = Math.random() * this.n, oy = Math.random() * this.n;
    for (let i = 0; i < this.delay.length; i++) {
      this.delay[i] = Math.hypot((i % this.n) - ox, Math.floor(i / this.n) - oy) / this.n * 420 + Math.random() * 60;
    }
    this.changedAt = instant ? -1e6 : performance.now();
  }

  resize() {
    const size = this.canvas.clientWidth;
    if (!size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.canvas.height = Math.round(size * dpr);
    this.draw(performance.now());
  }

  loop(now) {
    if (!this.visible) return;
    if (this.covered) { requestAnimationFrame((t) => this.loop(t)); return; } // escondido atrás de outro cartão
    this.pointer.power += (this.pointer.target - this.pointer.power) * .12;
    this.draw(now);
    requestAnimationFrame((t) => this.loop(t));
  }

  // Desenha em 3D: uma base de pontos apagados e, acima dela, duas camadas do símbolo.
  draw(now) {
    const { ctx, n, on, off, pointer } = this;
    const cell = this.canvas.width / n, center = this.canvas.width / 2, lens = n * 2.6;
    const lookX = clamp(pointer.x / n) - .5, lookY = clamp(pointer.y / n) - .5;
    const yaw = reducedMotion ? 0 : Math.sin(now / 1900) * .3 * (1 - pointer.power) + lookX * pointer.power * .9;
    const pitch = reducedMotion ? 0 : Math.cos(now / 2500) * .16 * (1 - pointer.power) - lookY * pointer.power * .9;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
    const tint = (amount) => `rgb(${off.map((channel, k) => Math.round(channel + (on[k] - channel) * amount)).join(",")})`;

    const layer = (depth, radiusOf, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < this.value.length; i++) {
        const radius = radiusOf(i);
        if (radius <= 0) continue;
        const x = (i % n) + .5 - n / 2, y = Math.floor(i / n) + .5 - n / 2;
        const z = depth + (depth ? this.lift[i] : 0);
        const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
        const y1 = y * cx - z1 * sx, z2 = z1 * cx + y * sx;
        const scale = lens / (lens - z2) * .9;
        const px = center + x1 * scale * cell, py = center + y1 * scale * cell, pr = radius * scale * cell;
        ctx.moveTo(px + pr, py);
        ctx.arc(px, py, pr, 0, Math.PI * 2);
      }
      ctx.fill();
    };

    for (let i = 0; i < this.value.length; i++) {
      const t = clamp((now - this.changedAt - this.delay[i]) / 620);
      const eased = 1 - Math.pow(1 - t, 3);
      this.value[i] = this.from[i] + (this.target[i] - this.from[i]) * eased;
      this.lift[i] = Math.sin(t * Math.PI) * 5; // na troca, os pontos saltam para a frente
    }

    const wave = (i) => (reducedMotion ? 0 : Math.sin(now / 900 + (i % n) * .35 + Math.floor(i / n) * .25) * .03);
    const size = (i, factor) => (this.value[i] < .05 ? 0 : clamp(this.value[i]) * (.42 + wave(i)) * factor);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    layer(0, () => .085, tint(0));
    layer(1.1, (i) => size(i, .8), tint(.38));
    layer(2.4, (i) => size(i, 1), tint(1));
  }
}

const glyphs = new Map($$(".glyph").map((canvas) => [canvas, new DotGlyph(canvas)]));


/* 03. MUNDO 3D =============================================================
   Uma nuvem de partículas fixa atrás da página. Cada forma é uma lista de
   pontos (x, y, z, w) em uma caixa de -1 a 1; trocar de seção faz a nuvem
   viajar de uma forma para a outra.
   w define a cor: 0 principal · 0.5 texto · 1 destaque · -1 apagada. */

// Cores das partículas em cada tema (o restante das cores está no style.css).
// "fundo" pinta a barra do navegador no celular.
const TEMAS = {
  noite: { fundo: "#0b140f", main: "#8eb898", hot: "#efaebf", text: "#f8f5ee", add: 1, glow: 1 },
  verde: { fundo: "#182a20", main: "#8eb898", hot: "#efaebf", text: "#f8f5ee", add: 1, glow: .8 },
  areia: { fundo: "#f8f5ee", main: "#203328", hot: "#c4506d", text: "#203328", add: 0, glow: 0 },
  rosa: { fundo: "#efaebf", main: "#203328", hot: "#873f59", text: "#203328", add: 0, glow: 0 }
};

/* Comportamento de cada forma.
   size: ponto em px · spin: giro contínuo · sway: balanço · tilt: inclinação · depth: escurece o fundo
   fx: [ondulação esférica, ondas de terreno, eco que se propaga, onda de voz] · fit: como ocupar o .palco · small: opacidade no celular
   scan: linha de leitura que percorre a forma · cel: ajustes que valem só no celular */
const MUNDO = {
  voz: { size: 1.8, sway: .1, depth: .2, fx: [0, 0, 0, 1], fill: 1, fit: "stretch", small: 1, cel: { fade: 0 } },
  "digital-humana": { size: 2.4, sway: .42, depth: .35, alpha: .82, glow: .55, scan: 1, fx: [0, 0, 0, 0], fill: 1.14, small: 1, cel: { sway: .34 } },
  icone: { size: 2.5, sway: .55, tilt: .1, depth: .35, fx: [0, 0, 0, 0], fill: .82, small: 0 },
  nuvem: { size: 2.2, spin: .07, depth: .6, fx: [.12, 0, 0, 0], fill: .9, small: .9, cel: { fill: .62 } },
  aspas: { size: 2.4, sway: .6, tilt: .08, depth: .4, alpha: .85, glow: .55, fx: [0, 0, 0, 0], fill: .95, small: .95, cel: { sway: .45, fill: .9 } },
  terreno: { size: 2.1, tilt: .42, depth: .8, alpha: .75, fx: [0, .13, 0, 0], fill: 1, fit: "width", small: .4,
    cel: { fit: "vertical", size: 2.2, small: .65, fx: [0, .24, 0, 0] } },
  eco: { size: 2.3, depth: 0, fx: [0, 0, 1, 0], fill: 1, fit: "stretch", small: .75, cel: { fit: "circle", fill: 1.12 } },
  logo: { size: 0, sway: .1, depth: .1, alpha: .72, glow: .4, fx: [0, 0, 0, 0], fill: .95, fit: "width", small: 1 }
};

const VOICE_STEPS = 300; // pontos em cada linha da onda de voz

const FORMAS = {
  /* Duas vozes em linhas contínuas: x é a posição na linha, y é a linha dentro do feixe,
     z é a voz (-1 ou 1). O movimento é calculado no shader, em live(). */
  voz(count) {
    const out = new Float32Array(count * 4), strands = Math.floor(count / VOICE_STEPS);
    for (let i = 0; i < count; i++) {
      const strand = Math.min(Math.floor(i / VOICE_STEPS), strands - 1), step = i % VOICE_STEPS;
      const voice = strand % 2 ? 1 : -1, v = strands > 2 ? Math.floor(strand / 2) / (Math.ceil(strands / 2) - 1) : 0;
      out.set([(step / (VOICE_STEPS - 1)) * 2 - 1, v, voice, v > .93 ? .5 : voice > 0 ? 1 : 0], i * 4);
    }
    return out;
  },

  // Impressão digital: cristas em espiral com pequenas falhas. Os pontos saem de uma sequência
  // de baixa discrepância (R2), que cobre a área por igual, sem os grumos de um sorteio comum.
  "digital-humana"(count) {
    const out = new Float32Array(count * 4);
    for (let i = 0, k = 1; i < count; k++) {
      const x = ((k * .7548776662) % 1) * 2 - 1, y = ((k * .5698402910) % 1) * 2 - 1;
      const oval = (x / .8) ** 2 + (y / (y > 0 ? .98 : 1)) ** 2;
      if (oval > 1) continue;
      const cx = x * 1.22, cy = (y - .08) * .86, r = Math.hypot(cx, cy), a = Math.atan2(cy, cx);
      const flow = r + .07 * Math.sin(a * 2 + 1.1) * r + .035 * Math.sin(a * 3 - r * 5);
      const arch = smooth((-y - .35) / .4); // na base, as cristas se abrem em arcos
      const ridge = Math.sin((flow * (1 - arch) + (.62 + cy * .55 + cx * cx * .5 + r * .28) * arch) * 58 + a);
      if (ridge < .05) continue;
      if (Math.sin(x * 23 + y * 9) * Math.sin(y * 27 - x * 13) > .9) continue;
      out.set([x, y, .3 * (1 - oval) + ridge * .035 - .1, r < .2 ? 1 : Math.sin(a * 2 + r * 9) > .5 ? .5 : 0], i * 4);
      i++;
    }
    return out;
  },

  nuvem(count) {
    const out = new Float32Array(count * 4), g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
    for (let i = 0; i < count; i++) out.set([g(), g(), g(), Math.random() < .16 ? 1 : Math.random() < .3 ? .5 : 0], i * 4);
    return out;
  },

  terreno(count) {
    const out = new Float32Array(count * 4), columns = Math.round(Math.sqrt(count * 2.2)), rows = Math.ceil(count / columns);
    for (let i = 0; i < count; i++) {
      const c = i % columns, r = Math.floor(i / columns);
      out.set([(c / columns - .5) * 3.6, 0, (r / rows - .5) * 2.2, r % 14 === 0 || c % 24 === 0 ? 1 : 0], i * 4);
    }
    return out;
  },

  // Ondas sonoras: anéis que se afastam do centro
  eco(count) {
    const out = new Float32Array(count * 4), rings = 24;
    for (let i = 0; i < count; i++) {
      const ring = i % rings, a = (i / count) * 6.2832 * 7 + ring, r = .7 + (ring / rings) * 1.2;
      out.set([Math.cos(a) * r, Math.sin(a) * r, 0, ring % 6 === 0 ? 1 : 0], i * 4);
    }
    return out;
  }
};

// Dá volume a um desenho plano: frente, verso e paredes laterais.
function extrude(front, edges, count, depth) {
  const out = new Float32Array(count * 4), pick = (list) => list[Math.floor(Math.random() * list.length)];
  const head = Math.min(front.length, Math.floor(count * .5));
  for (let i = 0; i < count; i++) {
    if (i < head) { const p = front[i]; out.set([p[0], p[1], depth, p[2]], i * 4); }
    else if (i % 3 === 0) { const p = pick(front); out.set([p[0], p[1], -depth, -1], i * 4); }
    else { const p = pick(edges); out.set([p[0], p[1], (Math.random() * 2 - 1) * depth, p[2] === 1 ? 1 : 0], i * 4); }
  }
  return out;
}

// Percorre uma imagem e separa os pontos de dentro e os da borda, em uma malha regular.
function traceMask(inside, width, height, limit) {
  let step = 1, front;
  do {
    front = [];
    for (let y = step / 2; y < height; y += step) for (let x = step / 2; x < width; x += step) { const w = inside(x | 0, y | 0); if (w !== null) front.push([x, y, w]); }
    if (front.length > limit) step *= Math.max(1.03, Math.sqrt(front.length / limit) * .98);
  } while (front.length > limit);
  const edges = [];
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const w = inside(x, y);
    if (w !== null && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) === null)) edges.push([x, y, w]);
  }
  return { front, edges, step };
}

function iconShape(name, count) {
  const size = 240, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.scale(size / 100, size / 100);
  GLYPHS[name](c);
  const alpha = c.getImageData(0, 0, size, size).data;
  const { front, edges } = traceMask((x, y) => (alpha[(y * size + x) * 4 + 3] > 128 ? 1 : null), size, size, count * .5);
  const norm = ([x, y, w]) => [(x / size - .5) * 2, (.5 - y / size) * 2, w];
  return extrude(front.map(norm), edges.map(([x, y]) => [...norm([x, y]).slice(0, 2), 0]), count, .17);
}

/* Lê o logo real (images/noman-logo.png) e converte em pontos. Se a leitura for bloqueada,
   como ao abrir o arquivo direto do computador, escreve NOMAN com a fonte do site. */
async function logoShape(count) {
  const width = 1200, height = 264, canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  let data = null;
  try {
    const image = new Image();
    image.src = $(".logo-link img").getAttribute("src");
    await Promise.race([image.decode(), new Promise((_, fail) => setTimeout(fail, 2500))]);
    c.drawImage(image, 0, 0, width, height);
    data = c.getImageData(0, 0, width, height).data;
  } catch { data = null; }

  const at = (x, y) => (y * width + x) * 4;
  let isInk = (x, y) => data[at(x, y) + 3] > 128;
  if (data && data[3] > 200) { // fundo opaco: separa pela diferença em relação ao canto
    const [r, g, b] = data;
    isInk = (x, y) => Math.abs(data[at(x, y)] - r) + Math.abs(data[at(x, y) + 1] - g) + Math.abs(data[at(x, y) + 2] - b) > 120;
  }
  let box = null;
  const measure = () => {
    let left = width, right = 0, top = height, bottom = 0, ink = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (isInk(x, y)) { ink++; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    return ink > 2000 && ink < width * height * .8 ? { left, right, top, bottom } : null;
  };
  if (data) box = measure();
  if (!box) {
    canvas.width = width; // limpa o canvas, inclusive o bloqueio de leitura
    const fresh = document.createElement("canvas"); fresh.width = width; fresh.height = height;
    const f = fresh.getContext("2d", { willReadFrequently: true });
    let size = 250;
    f.font = `800 ${size}px Manrope, sans-serif`;
    size *= (width * .96) / f.measureText("NOMAN").width;
    size = Math.min(size, 330);
    f.font = `800 ${size}px Manrope, sans-serif`;
    const left = (width - f.measureText("NOMAN").width) / 2, base = height / 2 + size * .36;
    f.fillStyle = "#fff"; f.fillText("NOMAN", left, base);
    const n = f.measureText("N").width, o = f.measureText("NO").width - n;
    f.fillStyle = "#efaebf"; f.beginPath(); f.arc(left + n + o / 2, base - size * .09, size * .1, 0, 7); f.fill();
    data = f.getImageData(0, 0, width, height).data;
    isInk = (x, y) => data[at(x, y) + 3] > 128;
    box = measure();
  }

  const color = (x, y) => { // os pontos rosados do logo continuam rosa
    if (!isInk(x, y)) return null;
    const i = at(x, y), [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    return r > g + 28 && r > b + 6 ? 1 : .5;
  };
  const { front, edges, step } = traceMask(color, width, height, count * .5);
  const half = (box.right - box.left) / 2, cx = (box.right + box.left) / 2, cy = (box.bottom + box.top) / 2;
  const norm = ([x, y, w]) => [(x - cx) / half, (cy - y) / half, w];
  MUNDO.logo.step = step / half; // distância entre pontos, para definir o tamanho deles
  MUNDO.logo.ratio = (box.bottom - box.top) / (box.right - box.left);
  return extrude(front.map(norm), edges.map(norm), count, .045);
}

class World {
  constructor(canvas) {
    this.canvas = canvas;
    const options = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" };
    this.gl2 = canvas.getContext("webgl2", options); // com WebGL 2, as linhas ganham suavização (MSAA)
    this.gl = this.gl2 || canvas.getContext("webgl", options);
    this.count = innerWidth <= 900 ? 12000 : 24000;
    this.quality = 1; // resolução: cai sozinha em aparelhos lentos (ver pace)
    this.pace = 1 / 60;
    this.lift = 0;
    this.manual = false; // true enquanto a abertura controla a cena
    this.glowScale = 1;
    // Estado visível: posição (px a partir do centro), escala, giro, opacidade...
    this.c = { x: 0, y: 0, sx: 300, sy: 300, sz: 300, rx: 0, ry: 0, rz: 0, alpha: 0, size: 2, depth: 1, turb: .4, glow: 1, add: 1, mix: 1, voice: 1, reach: 1.3, fade: 1, scan: 0 };
    this.colors = { main: [0, 0, 0], hot: [0, 0, 0], text: [0, 0, 0] };
    this.mouse = { x: 9999, y: 9999, lx: 0, ly: 0, nx: 0, ny: 0, power: 0, target: 0 };
    this.shockwave = { x: 0, y: 0, age: 99, power: 0 };
    this.travel = 1;
    this.ok = Boolean(this.gl) && this.build();
    window.addEventListener("resize", () => { if (!this.lost) this.resize(); });
  }

  // Também é chamada quando o navegador devolve o WebGL depois de tê-lo desligado.
  build() {
    const { gl } = this;
    this.buffers = {};
    this.targets = {};
    this.width = 0;
    this.msaa = null;
    const vertex = `
      precision highp float;
      attribute vec4 aFrom, aTo, aSeed;
      uniform vec2 uView, uPos, uVertical; uniform vec4 uFxA, uFxB; uniform vec3 uScale, uRot, uMouse; uniform vec4 uShock;
      uniform vec3 uMain, uHot, uText;
      uniform float uDpr, uTime, uMix, uSize, uTurb, uAlpha, uDepth, uGrain, uVoice, uReach, uFade, uScan;
      varying vec4 vColor; varying float vSoft;
      const float LENS = 1200.;

      vec3 live(vec4 s, vec4 fx){
        vec3 p = s.xyz;
        if (fx.w > .5) { // voz: feixes que abrem, giram e se cruzam
          float x = s.x, v = s.y, who = s.z, body = pow(max(cos(x * 1.5708), 0.), 1.3);
          float a = x * 4.6 * (1. + who * .12) - uTime * 1.15 * who + v * 1.5 + who * 1.1;
          float swell = .72 + .28 * sin(x * 2.3 - uTime * .8 + who);
          float y = sin(a) * (.2 + v * .62) + sin(x * 9.5 + uTime * 1.9 + v * 2.2) * .13 + sin(x * 21. - uTime * 3.4) * .035;
          return vec3(x, y * body * swell * uVoice, cos(a) * body * .55 * uVoice);
        }
        if (fx.z > .5) { // eco: cada anel nasce perto do texto e se afasta
          float r = length(p.xy);
          p.xy *= (.7 + fract((r - .7) / 1.2 + uTime * .022) * 1.2) / r;
          return p;
        }
        float n = sin(p.x * 3.2 + uTime * .9) * sin(p.y * 3.6 - uTime * .7) + sin(p.z * 4. + uTime * 1.1) * .5;
        p *= 1. + fx.x * n * step(s.w, 1.5);
        p.y += fx.y * (sin(p.x * 3.1 + uTime * .8) * .6 + sin(p.z * 4.3 - uTime) * .45 + sin((p.x + p.z) * 6.5 + uTime * .6) * .2);
        return p;
      }

      // Cor e intensidade de um ponto conforme w
      vec4 paint(vec4 s){
        float w = s.w;
        if (w < -.5) return vec4(uMain, .34);
        if (w < .25) return vec4(uMain, .85);
        if (w < .75) return vec4(uText, 1.);
        return vec4(uHot, 1.);
      }

      vec3 rotate(vec3 p, vec3 r){
        float c = cos(r.z), s = sin(r.z); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        c = cos(r.y); s = sin(r.y); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
        c = cos(r.x); s = sin(r.x); p.yz = vec2(p.y * c - p.z * s, p.z * c + p.y * s);
        return p;
      }

      void main(){
        // Cada partícula parte em um momento próprio, em onda da esquerda para a direita
        float order = aSeed.x * .6 + clamp(aTo.x * .25 + .25, 0., .4);
        float m = clamp((uMix - order * .5) / .5, 0., 1.);
        m = m < .5 ? 4. * m * m * m : 1. - pow(-2. * m + 2., 3.) / 2.;
        float air = sin(m * 3.14159);

        vec3 p = mix(live(aFrom, uFxA), live(aTo, uFxB), m);
        vec3 p0 = p, q = p * 2.2;
        p += air * uTurb * vec3(sin(q.y * 1.7 + uTime * 1.3 + aSeed.x * 5.), cos(q.x * 1.9 - uTime + aSeed.y * 5.), sin(q.x + q.y + aSeed.z * 6.28));
        p.xy = mat2(cos(air * uTurb * 1.4), sin(air * uTurb * 1.4), -sin(air * uTurb * 1.4), cos(air * uTurb * 1.4)) * p.xy;

        // Leitura biométrica: uma linha sobe e desce, acende e levanta os pontos por onde passa
        float gap = (p0.y - sin(uTime * .95) * 1.08) * 8.;
        float scan = exp(-gap * gap) * uScan;
        p.z += scan * .13;

        p = rotate(p, uRot);
        // Gira a onda já inclinada, preservando a ondulação e a largura.
        float turn = -1.57079633 * mix(uVertical.x, uVertical.y, m);
        p.xy = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p.xy;
        float shade = mix(1., .22 + .78 * smoothstep(-.9, .8, p.z), uDepth);
        p *= uScale; p.xy += uPos;

        float persp = LENS / max(LENS - p.z, 70.);
        vec2 screen = p.xy * persp;

        // Mouse: afasta e acende as partículas próximas
        vec2 away = screen - uMouse.xy; float near = exp(-dot(away, away) / 15000.) * uMouse.z;
        screen += normalize(away + .001) * near * 62.;

        // Onda de choque
        vec2 fromShock = screen - uShock.xy; float ring = (length(fromShock) - uShock.z * 1300.) / 90.;
        float hit = exp(-ring * ring) * uShock.w;
        screen += normalize(fromShock + .001) * hit * 70.;

        gl_Position = vec4(screen / (uView * .5), 0., 1.);

        vec4 color = mix(paint(aFrom), paint(aTo), m);
        color.rgb = mix(color.rgb, uHot, clamp(near * .9 + hit + scan, 0., 1.));

        float size = uSize * mix(1., .55 + aSeed.z * .95, uGrain) * persp * (1. + near * .9 + hit * 1.2 + scan * .8 + max(color.a - 1., 0.) * .8 + air * .25);
        float blur = clamp((persp - 1.7) * .7, 0., 3.);
        size *= 1. + blur;
        float alpha = min(color.a, 1.4) * shade * uAlpha / (1. + blur * blur * 2.);
        alpha *= mix(1., .62 + scan * 1.1, uScan); // fora da linha de leitura, a digital descansa

        // voz: revela a linha a partir do centro e suaviza a ponta esquerda, atrás do texto
        float isVoice = uFxB.w * m + uFxA.w * (1. - m), at = mix(aFrom.x, aTo.x, m);
        alpha *= mix(1., (1. - smoothstep(uReach - .12, uReach, abs(at))) * mix(1., smoothstep(-.8, .05, at), uFade), isVoice);
        alpha *= mix(1., smoothstep(.7, .95, length(p0.xy)), uFxB.z * m);

        float px = size * uDpr;
        alpha *= min(px / 1.4, 1.); // pontos menores que um pixel ficam mais fracos, sem cintilar
        vSoft = clamp(blur * .5, 0., .9);
        vColor = vec4(color.rgb, alpha);
        gl_PointSize = clamp(px, 1.4, 90.);
      }`;
    const fragment = `
      precision mediump float;
      varying vec4 vColor; varying float vSoft; uniform float uAdd, uLine;
      void main(){
        float a = uLine > .5 ? vColor.a : (1. - smoothstep(.62 - vSoft * .6, 1., length(gl_PointCoord - .5) * 2.)) * vColor.a;
        gl_FragColor = vec4(vColor.rgb * a, a * (1. - uAdd * .55));
      }`;
    // Brilho (bloom): a cena é reduzida, desfocada em dois tamanhos e somada de volta
    const quad = "attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }";
    const blur = `
      precision mediump float; varying vec2 v; uniform sampler2D uTex; uniform vec2 uStep;
      void main(){
        vec4 s = texture2D(uTex, v) * .204;
        s += (texture2D(uTex, v + uStep * 1.41) + texture2D(uTex, v - uStep * 1.41)) * .304;
        s += (texture2D(uTex, v + uStep * 3.29) + texture2D(uTex, v - uStep * 3.29)) * .094;
        gl_FragColor = s;
      }`;
    const compose = `
      precision mediump float; varying vec2 v; uniform sampler2D uScene, uA, uB; uniform float uGlow;
      void main(){
        vec4 s = texture2D(uScene, v);
        vec3 g = (texture2D(uA, v).rgb * .75 + texture2D(uB, v).rgb * 1.25) * uGlow;
        gl_FragColor = vec4(s.rgb + g, clamp(s.a + max(g.r, max(g.g, g.b)) * .25, 0., 1.));
      }`;

    this.points = this.program(vertex, fragment);
    this.blurPass = this.program(quad, blur);
    this.finalPass = this.program(quad, compose);
    if (!this.points || !this.blurPass || !this.finalPass) return false;

    const seeds = new Float32Array(this.count * 4).map(() => Math.random());
    this.seedBuffer = this.buffer(seeds);
    const pairs = [], strands = Math.floor(this.count / VOICE_STEPS);
    for (let s = 0; s < strands; s++) for (let k = 0; k < VOICE_STEPS - 1; k++) pairs.push(s * VOICE_STEPS + k, s * VOICE_STEPS + k + 1);
    this.lineCount = pairs.length;
    this.lineAlpha = 25 / strands;
    this.lineBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.lineBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(pairs), gl.STATIC_DRAW);
    this.quadBuffer = this.buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    if (this.logo) this.add("logo", this.logo);
    this.resize();
    return true;
  }

  program(vertex, fragment) {
    const { gl } = this, handle = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(handle, shader);
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) return null;
    const cache = {};
    return { handle, u: (name) => (cache[name] ??= gl.getUniformLocation(handle, name)), a: (name) => gl.getAttribLocation(handle, name) };
  }

  buffer(data) {
    const { gl } = this, buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }

  target(name, width, height) {
    const { gl } = this, old = this.targets[name];
    if (old) { gl.deleteTexture(old.texture); gl.deleteFramebuffer(old.frame); }
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
      .forEach(([key, value]) => gl.texParameteri(gl.TEXTURE_2D, key, value));
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    this.targets[name] = { texture, frame, width, height };
  }

  // Tela com 4 amostras por pixel, onde a cena é desenhada antes de ir para a textura "scene".
  smoothTarget(width, height) {
    const gl = this.gl2;
    if (!gl) return;
    if (this.msaa) { gl.deleteRenderbuffer(this.msaa.store); gl.deleteFramebuffer(this.msaa.frame); }
    const samples = Math.min(width * height > 5e6 ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES));
    const store = gl.createRenderbuffer(), frame = gl.createFramebuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, store);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, store);
    this.msaa = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE ? { store, frame } : null;
  }

  /* No celular, a rolagem acontece fora do JavaScript: um canvas fixo na tela persegue a página
     sempre um instante atrasado, e as formas tremem. Por isso, em telas de toque o canvas fica
     preso à página (.is-docked), com sobra acima e abaixo, e dock() só o reposiciona. As medidas
     usam vh, que não muda quando a barra do navegador aparece ou some. */
  resize(force) {
    const docked = touchScreen && isNarrow();
    this.canvas.classList.toggle("is-docked", docked);
    if (!docked) this.canvas.style.transform = "";
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight;
    if (!width || !height || (!force && this.width === width && this.height === height && this.docked === docked)) return;
    Object.assign(this, { width, height, docked, view: docked ? innerHeight : height, top: -1 });
    this.dpr = Math.min(devicePixelRatio || 1, width <= 900 ? 2 : 1.5) * this.quality;
    const w = (this.canvas.width = Math.round(width * this.dpr)), h = (this.canvas.height = Math.round(height * this.dpr));
    this.target("scene", w, h);
    this.smoothTarget(w, h);
    for (const [name, factor] of [["a1", 4], ["a2", 4], ["b1", 10], ["b2", 10]]) this.target(name, Math.max(1, Math.round(w / factor)), Math.max(1, Math.round(h / factor)));
  }

  // lift: distância entre o centro da tela e o centro do canvas.
  dock() {
    if (!this.docked) { this.lift = 0; return; }
    const spare = (this.height - this.view) / 2;
    const top = Math.round(clamp(scrollY - spare, 0, Math.max(0, document.body.offsetHeight - this.height)));
    if (top !== this.top) { this.top = top; this.canvas.style.transform = `translate3d(0, ${top}px, 0)`; }
    this.lift = top - scrollY + (this.height - this.view) / 2;
  }

  // Se os quadros demoram demais por alguns segundos, reduz a resolução (no máximo duas vezes).
  watchPace(delta) {
    this.pace += (Math.min(delta, .1) - this.pace) * .03;
    if (this.manual || this.quality < .6 || this.pace < .038) return;
    this.quality *= .75;
    this.pace = 1 / 60;
    this.resize(true);
  }

  add(name, data) { this.buffers[name] = this.buffer(data); }

  // As formas são criadas só quando usadas pela primeira vez.
  need(name) {
    if (!this.buffers[name]) this.add(name, FORMAS[name] ? FORMAS[name](this.count) : iconShape(name, this.count));
    return this.buffers[name];
  }

  config(name) {
    const cfg = MUNDO[name] || MUNDO.icone;
    return cfg.cel && this.width <= 900 ? { ...cfg, ...cfg.cel } : cfg;
  }

  pair(from, to) { this.need(from); this.need(to); this.from = from; this.to = to; }

  // Pede uma nova forma; se já houver uma troca em andamento, ela acelera e a nova entra em seguida.
  go(name, slot) {
    if (name === this.to && !this.next) { this.slot = slot || this.slot; return; }
    if (this.c.mix < 1) { this.next = name === this.to ? null : { name, slot }; return; }
    this.pair(this.to || name, name);
    this.next = null;
    this.slot = slot;
    this.c.mix = 0;
    this.duration = 1.5;
    this.c.turb = .32;
    this.travel = 0;
    const lim = (value, size) => clamp(value, -size * 1.2, size * 1.2);
    this.origin = { x: lim(this.c.x, this.width), y: lim(this.c.y, this.view), sx: this.c.sx, sy: this.c.sy, sz: this.c.sz };
    const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
    this.c.ry = wrap(this.c.ry); this.c.rz = wrap(this.c.rz);
  }

  theme(name, instant) {
    this.skin = TEMAS[name];
    if (instant) { ["main", "hot", "text"].forEach((key) => { this.colors[key] = hexToRgb(this.skin[key]).map((v) => v / 255); }); this.c.add = this.skin.add; this.c.glow = this.skin.glow; }
  }

  shock(x, y, power = 1) { this.shockwave = { x: x - this.width / 2, y: this.view / 2 - y, age: 0, power }; }

  follow(delta) {
    const { c } = this, cfg = this.config(this.to), narrow = this.width <= 900;
    if (c.mix < 1) {
      c.mix = Math.min(1, c.mix + (delta / this.duration) * (this.next ? 2.4 : 1));
      if (c.mix === 1 && this.next) this.go(this.next.name, this.next.slot);
    }
    this.travel = Math.min(1, this.travel + delta / 1.35);
    const e = 1 - Math.pow(1 - this.travel, 4);

    const target = cfg.fit === "vertical" ? $(".process-steps") : this.slot;
    const box = target?.getBoundingClientRect();
    if (box) {
      const half = cfg.fit === "width" ? box.width / 2 : Math.min(box.width, box.height) / 2;
      const goal = { x: box.left + box.width / 2 - this.width / 2, y: this.view / 2 - box.top - box.height / 2, sx: half * cfg.fill, sy: half * cfg.fill, sz: half * cfg.fill };
      if (cfg.fit === "stretch") { goal.sx = box.width / 2; goal.sy = box.height / 2; }
      if (cfg.fit === "vertical") {
        goal.sy = box.height / 3.6;
        goal.sx = box.width * .75;
        goal.sz = half * .25;
      }
      if (cfg.fit === "circle") goal.sx = goal.sy = Math.max(box.width, box.height) / 2 * cfg.fill;
      Object.keys(goal).forEach((key) => { c[key] = this.origin ? this.origin[key] + (goal[key] - this.origin[key]) * e : goal[key]; });
    }

    const k = 1 - Math.exp(-delta * 3.2), t = this.time;
    c.ry += cfg.spin ? cfg.spin * delta : ((cfg.sway ? Math.sin(t * .55) * cfg.sway : 0) - c.ry) * k;
    c.rz += cfg.roll ? cfg.roll * delta : -c.rz * k;
    c.rx += ((cfg.tilt || 0) - c.rx) * k;
    const alpha = this.hidden ? 0 : (cfg.alpha ?? 1) * (narrow ? cfg.small : 1);
    c.alpha += (alpha - c.alpha) * (1 - Math.exp(-delta * 4));
    c.size += (this.pointSize(cfg) - c.size) * k;
    c.depth += (cfg.depth - c.depth) * k;
    this.glowScale = cfg.glow ?? 1;
    // A intensidade da voz varia como uma fala; com o microfone ligado, é a fala de verdade.
    const speech = mic.on ? .12 + readVoice() * 2 : 1.05 + .3 * Math.sin(t * 1.3) * Math.sin(t * .47 + 1);
    c.voice += (speech - c.voice) * (1 - Math.exp(-delta * (mic.on ? (speech > c.voice ? 16 : 5) : 1.8)));
    c.scan += ((cfg.scan || 0) - c.scan) * k;
    c.reach += (1.3 - c.reach) * k;
    c.fade += ((cfg.fade ?? 1) - c.fade) * k;
  }

  // Em telas pequenas a forma encolhe, e os pontos encolhem junto para não virarem uma mancha.
  pointSize(cfg) {
    if (cfg.step) return cfg.step * this.c.sx * .9;
    return cfg.size * (this.width <= 900 ? clamp(Math.sqrt(this.c.sx * this.c.sy) / 210, .55, 1) : 1);
  }

  update(now, delta) {
    this.time = now;
    const { c, mouse, skin, shockwave } = this;
    this.dock();
    if (!this.manual) this.follow(delta);
    const k = 1 - Math.exp(-delta * 5), quick = 1 - Math.exp(-delta * 11);
    ["main", "hot", "text"].forEach((key) => {
      const goal = hexToRgb(skin[key]);
      this.colors[key] = this.colors[key].map((v, i) => v + (goal[i] / 255 - v) * k);
    });
    c.add += (skin.add - c.add) * k;
    if (!this.manual) c.glow += (skin.glow * this.glowScale - c.glow) * k;
    mouse.lx += (mouse.x - mouse.lx) * quick; mouse.ly += (mouse.y - mouse.ly) * quick;
    mouse.power += (mouse.target - mouse.power) * k;
    shockwave.age += delta;
    if (c.alpha < .004) { if (!this.blank) { this.clear(); this.blank = true; } return; }
    this.blank = false;
    this.draw();
  }

  clear() { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }

  draw() {
    const { gl, c, points, colors, mouse, shockwave, targets } = this, { u, a } = points;
    const attribute = (program, name, buffer, size) => {
      const location = program.a(name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      return location;
    };

    // 1. Partículas
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa ? this.msaa.frame : targets.scene.frame);
    gl.viewport(0, 0, targets.scene.width, targets.scene.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(points.handle);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const used = [attribute(points, "aFrom", this.need(this.from), 4), attribute(points, "aTo", this.need(this.to), 4), attribute(points, "aSeed", this.seedBuffer, 4)];
    const grain = (name) => (name === "logo" ? 0 : 1);
    gl.uniform2f(u("uView"), this.width, this.height);
    gl.uniform2f(u("uVertical"), this.config(this.from).fit === "vertical" ? 1 : 0, this.config(this.to).fit === "vertical" ? 1 : 0);
    gl.uniform2f(u("uPos"), c.x, c.y + this.lift);
    gl.uniform3f(u("uScale"), c.sx, c.sy, c.sz);
    gl.uniform3f(u("uRot"), c.rx + mouse.ny * .22, c.ry + mouse.nx * .4, c.rz);
    gl.uniform4fv(u("uFxA"), this.config(this.from).fx);
    gl.uniform4fv(u("uFxB"), this.config(this.to).fx);
    gl.uniform3f(u("uMouse"), mouse.lx, mouse.ly + this.lift, mouse.power);
    gl.uniform4f(u("uShock"), shockwave.x, shockwave.y + this.lift, shockwave.age, shockwave.power * Math.exp(-shockwave.age * 2.2));
    gl.uniform3fv(u("uMain"), colors.main); gl.uniform3fv(u("uHot"), colors.hot); gl.uniform3fv(u("uText"), colors.text);
    Object.entries({ uDpr: this.dpr, uTime: this.time % 1000, uMix: c.mix, uSize: c.size, uTurb: c.turb, uAlpha: c.alpha, uVoice: c.voice, uReach: c.reach, uFade: c.fade, uScan: c.scan, uLine: 0, uDepth: c.depth, uAdd: c.add, uGrain: grain(this.from) + (grain(this.to) - grain(this.from)) * smooth(c.mix) })
      .forEach(([name, value]) => gl.uniform1f(u(name), value));
    // A voz é desenhada com linhas; ao trocar de forma, as linhas se desfazem em pontos.
    const lines = (this.to === "voz" ? (this.from === "voz" ? 1 : smooth((c.mix - .75) / .25)) : this.from === "voz" ? 1 - smooth(c.mix / .22) : 0);
    if (lines < 1) {
      gl.uniform1f(u("uAlpha"), c.alpha * (1 - lines));
      gl.drawArrays(gl.POINTS, 0, this.count);
    }
    if (lines > 0) {
      gl.uniform1f(u("uAlpha"), c.alpha * lines * this.lineAlpha);
      gl.uniform1f(u("uLine"), 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.lineBuffer);
      gl.drawElements(gl.LINES, this.lineCount, gl.UNSIGNED_SHORT, 0);
    }
    used.forEach((location) => gl.disableVertexAttribArray(location));
    gl.disable(gl.BLEND);
    if (this.msaa) {
      const { width, height } = targets.scene;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaa.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.scene.frame);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }

    // 2. Brilho
    const pass = (program, to, bind) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.frame : null);
      gl.viewport(0, 0, to ? to.width : this.canvas.width, to ? to.height : this.canvas.height);
      gl.useProgram(program.handle);
      bind(program.u);
      const location = attribute(program, "p", this.quadBuffer, 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(location);
    };
    const texture = (unit, item) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, item.texture); };
    if (c.glow > .01) {
      [["scene", "a1", 1, 0], ["a1", "a2", 0, 1], ["a2", "b1", 1, 0], ["b1", "b2", 0, 1]].forEach(([source, goal, x, y]) => {
        const to = targets[goal];
        pass(this.blurPass, to, (un) => { texture(0, targets[source]); gl.uniform1i(un("uTex"), 0); gl.uniform2f(un("uStep"), x / to.width, y / to.height); });
      });
    }

    // 3. Resultado na tela
    pass(this.finalPass, null, (un) => {
      ["scene", "a2", "b2"].forEach((name, i) => texture(i, targets[name]));
      gl.uniform1i(un("uScene"), 0); gl.uniform1i(un("uA"), 1); gl.uniform1i(un("uB"), 2);
      gl.uniform1f(un("uGlow"), Math.max(c.glow, 0));
    });
    gl.activeTexture(gl.TEXTURE0);
  }
}

// Decide a forma e o tema a partir da seção que está na tela.
const worldSections = $$("[data-mundo]");
const browserBar = $('meta[name="theme-color"]');
let world = null, currentTheme = "", manifestoReady = false;

function directWorld() {
  if (!world || world.manual) return;
  const line = innerHeight * .62;
  let section = worldSections[0];
  worldSections.forEach((item) => { if (item.getBoundingClientRect().top < line) section = item; });

  if (section.dataset.tema !== currentTheme) {
    currentTheme = section.dataset.tema;
    document.body.dataset.temaAtual = currentTheme;
    world.theme(currentTheme);
    browserBar.content = TEMAS[currentTheme].fundo; // a barra do navegador acompanha a seção
  }
  if (mic.on && section.id !== "inicio") stopVoice();
  let shape = section.dataset.mundo;
  // O logo em partículas é gerado em segundo plano: até ficar pronto, a nuvem espera apagada.
  // No celular, os serviços têm cartões próprios e a nuvem descansa.
  world.hidden = shape === "vazio" || (shape === "servicos" && isNarrow()) || (shape === "logo" && !world.buffers.logo);
  if (world.hidden) return;
  if (shape === "servicos") shape = services[activeService].dataset.glyph;
  if (shape === "manifesto") shape = manifestoReady ? "aspas" : "nuvem";
  world.go(shape, $(".palco", section));
}


/* 04. ABERTURA =============================================================
   Silêncio → voz → marca. Uma linha de luz começa a vibrar, cresce como uma fala e se alinha.
   Dela surge o logo, que segue para o cabeçalho enquanto a mesma onda ocupa seu lugar no hero. */
const introScreen = $("#intro-screen");

function releaseIntro() {
  window.clearTimeout(window.__nomanIntroFailsafe);
  root.classList.remove("intro-active", "intro-fallback");
  introScreen?.remove();
}

function runIntro() {
  const logo = $("#intro-logo"), skip = $("#intro-skip");
  // Sem o mundo 3D, a mesma sequência roda só com o logo.
  const c = world ? world.c : { voice: 0, reach: 0, glow: 0, alpha: 0, sy: 0 };
  const narrow = innerWidth < 900;
  gsap.ticker.lagSmoothing(500, 33);
  lenis?.stop();
  if (world) world.manual = true;
  Object.assign(c, { x: 0, y: 0, sx: innerWidth * .62, sy: innerHeight * (narrow ? .24 : .36), sz: Math.min(innerWidth, innerHeight) * .4, rx: 0, ry: 0, rz: 0, alpha: 1, size: 1.8, depth: .2, mix: 1, voice: 0, reach: 0, fade: 0, glow: .5 });
  gsap.set(logo, { xPercent: -50, yPercent: -50, x: 0, y: 0, clipPath: "inset(50% 0% 50% 0%)" });

  const tl = gsap.timeline({ delay: .15 });
  // Silêncio: a linha se estende pela tela
  tl.addLabel("linha", 0).to(c, { reach: 1.3, duration: 1, ease: "expo.inOut" }, "linha");

  // Voz: a onda cresce em dois impulsos, como quem começa a falar
  tl.to(c, { voice: .5, glow: .8, duration: .6, ease: "power2.inOut" }, .6)
    .to(c, { voice: 1.5, glow: 1.2, duration: .8, ease: "power3.inOut" }, 1.2);

  // Marca: a linha fica reta, recolhe até a largura do logo e ele se abre a partir dela
  tl.addLabel("marca", 2.5)
    .to(c, { voice: 0, glow: 1.5, duration: .7, ease: "power3.inOut" }, "marca-=.3")
    .to(c, { reach: () => (logo.offsetWidth / 2 / (innerWidth * .62)) + .06, duration: .65, ease: "expo.inOut" }, "marca-=.1")
    .set(logo, { autoAlpha: 1 }, "marca+=.42")
    .to(logo, { clipPath: "inset(0% 0% 0% 0%)", duration: .85, ease: "expo.out" }, "marca+=.42")
    .to(c, { alpha: 0, duration: .4, ease: "power2.out" }, "marca+=.45")
    .add(() => finish(true), "marca+=1.5");
  if (!world) tl.seek("marca+=.4"); // sem a onda, vai direto ao logo

  let finished = false;
  function finish(withLogo) {
    if (finished) return;
    finished = true;
    window.__nomanReleaseIntro = null;
    tl.kill();
    gsap.killTweensOf(c);
    skip.remove();
    introScreen.style.pointerEvents = "none";

    gsap.to(logo, { autoAlpha: 0, scale: .94, duration: withLogo === true ? .65 : .25, ease: "power2.inOut" });

    if (world) { // a onda reaparece e vai para o lugar dela no hero
      if (withLogo === true) Object.assign(c, { voice: 0, reach: 0 });
      world.origin = { x: c.x, y: c.y, sx: c.sx, sy: c.sy, sz: c.sz };
      world.travel = 0;
      world.manual = false;
    }
    gsap.delayedCall(withLogo === true ? .55 : .15, () => {
      root.classList.remove("intro-active");
      window.clearTimeout(window.__nomanIntroFailsafe);
      lenis?.start();
      if (lenis) gsap.ticker.lagSmoothing(0);
      ScrollTrigger.refresh();
      enterHero();
    });
    gsap.delayedCall(1.75, () => introScreen.remove());
  }

  window.__nomanReleaseIntro = () => finish(false);
  // A proteção do index.html conta desde o início do carregamento. Com tudo carregado, a contagem
  // recomeça, para uma conexão lenta não cortar a abertura no meio.
  window.clearTimeout(window.__nomanIntroFailsafe);
  window.__nomanIntroFailsafe = window.setTimeout(() => window.__nomanReleaseIntro?.(), 10000);
  skip.hidden = false;
  skip.addEventListener("click", finish);
  window.addEventListener("keydown", (event) => { if (event.key === "Escape") finish(); });
}


/* VOZ DO VISITANTE: com permissão, o microfone movimenta a onda do hero. O volume é lido no próprio
   aparelho, quadro a quadro: nada é gravado nem enviado. Desliga ao sair do hero ou trocar de aba. */
const mic = { on: false, level: 0 };
const voiceButton = $("#voice-button");

function voiceLabel(title, note) { $("b", voiceButton).textContent = title; $("small", voiceButton).textContent = note; }

function readVoice() {
  mic.analyser.getByteTimeDomainData(mic.samples);
  let sum = 0;
  for (const sample of mic.samples) sum += ((sample - 128) / 128) ** 2;
  mic.level = clamp(Math.sqrt(sum / mic.samples.length) * 5.5);
  voiceButton.style.setProperty("--volume", mic.level.toFixed(3));
  return mic.level;
}

function stopVoice() {
  if (!mic.on) return;
  mic.on = false;
  mic.stream.getTracks().forEach((track) => track.stop());
  mic.audio.close();
  voiceButton.setAttribute("aria-pressed", "false");
  voiceButton.style.removeProperty("--volume");
  voiceLabel("Fale com a onda", "nada é gravado");
}

async function startVoice() {
  voiceButton.disabled = true;
  try {
    mic.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mic.audio = new (window.AudioContext || window.webkitAudioContext)();
    await mic.audio.resume();
    mic.analyser = mic.audio.createAnalyser();
    mic.analyser.fftSize = 512;
    mic.samples = new Uint8Array(mic.analyser.fftSize);
    mic.audio.createMediaStreamSource(mic.stream).connect(mic.analyser);
    mic.on = true;
    voiceButton.setAttribute("aria-pressed", "true");
    voiceLabel("Ouvindo você", "toque para parar");
  } catch {
    mic.stream?.getTracks().forEach((track) => track.stop());
    voiceLabel("Microfone indisponível", "libere o acesso no navegador");
  }
  voiceButton.disabled = false;
}

function setupVoice() {
  if (!navigator.mediaDevices?.getUserMedia) return; // exige https
  voiceButton.hidden = false;
  voiceButton.addEventListener("click", () => (mic.on ? stopVoice() : startVoice()));
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopVoice(); });
}


/* 05. ENTRADA DO HERO ====================================================== */
const heroParts = {
  lines: $$(".hero-title-line > *"),
  soft: $$(".hero-copy .eyebrow, .lead, .hero .actions > *, .hero-note, .voice-button, .hero-pillars > div")
};

// Revela um elemento em retícula: pontos crescem até formar a imagem inteira.
function halftone(element, options = {}) {
  const cell = options.cell || 20;
  element.classList.add("halftone");
  element.style.setProperty("--cell", `${cell}px`);
  return gsap.fromTo(element, { "--dot": "0px" }, {
    "--dot": `${cell * .74}px`,
    duration: options.duration || 1.5,
    delay: options.delay || 0,
    ease: "power2.inOut",
    onComplete: () => element.classList.remove("halftone")
  });
}

function prepareHero() {
  gsap.set(heroParts.lines, { yPercent: 125, rotation: 4, transformOrigin: "0 100%" });
  gsap.set(heroParts.soft, { autoAlpha: 0, y: 26 });
  gsap.set(".site-header", { autoAlpha: 0 });
}

function enterHero() {
  gsap.delayedCall(.4, () => decode($(".hero .eyebrow"), 1.3));
  gsap.timeline()
    .to(heroParts.lines, { yPercent: 0, rotation: 0, duration: 1.25, ease: "expo.out", stagger: .09 })
    .to(heroParts.soft, { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out", stagger: .06 }, .4)
    .to(".site-header", { autoAlpha: 1, duration: .6, ease: "power1.inOut", clearProps: "opacity,visibility" }, .55);
}


/* 06. NAVEGAÇÃO ============================================================ */
const header = $(".site-header");
const menuButton = $(".menu");
const navDot = $("#nav-floating-btn");
const navProgress = $("#nav-progress");

function setMenu(open) {
  header.classList.toggle("menu-open", open);
  root.classList.toggle("menu-locked", open && isNarrow()); // no celular o menu ocupa a tela: a página para
  [menuButton, navDot].forEach((button) => button.setAttribute("aria-expanded", String(open)));
  menuButton.textContent = open ? "Fechar" : "Menu";
  menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  navDot.setAttribute("aria-label", open ? "Fechar menu de navegação" : "Abrir menu de navegação");
}

const toggleMenu = () => setMenu(!header.classList.contains("menu-open"));
menuButton.addEventListener("click", toggleMenu);
navDot.addEventListener("click", toggleMenu);

$$("a", header).forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("click", (event) => {
  if (!header.contains(event.target) && !navDot.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

// Ao rolar, a barra dá lugar ao ponto, e o anel mostra o quanto da página já foi lido.
let wasScrolled = false;
function onScroll() {
  const scrolled = window.scrollY > 80;
  if (scrolled !== wasScrolled) {
    document.body.classList.toggle("page-scrolled", scrolled);
    setMenu(false);
    wasScrolled = scrolled;
  }
  const total = root.scrollHeight - window.innerHeight;
  navProgress.style.strokeDashoffset = 1 - clamp(window.scrollY / total);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Marca no menu a seção que está no centro da tela.
const navLinks = $$("nav a", header);
const sectionObserver = new IntersectionObserver((entries) => {
  entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
    navLinks.forEach((link) => link.classList.toggle("is-current", link.hash === `#${entry.target.id}`));
  });
}, { rootMargin: "-50% 0px -50% 0px" });
navLinks.forEach((link) => { const section = $(link.hash); if (section) sectionObserver.observe(section); });


/* 07. CURSOR E BOTÕES ====================================================== */
if (canAnimate && finePointer) {
  const cursor = $("#custom-cursor");
  const moveX = gsap.quickTo(cursor, "x", { duration: .45, ease: "power3" });
  const moveY = gsap.quickTo(cursor, "y", { duration: .45, ease: "power3" });
  let shown = false;

  window.addEventListener("pointermove", (event) => {
    if (!shown) { gsap.set(cursor, { x: event.clientX, y: event.clientY }); shown = true; }
    moveX(event.clientX);
    moveY(event.clientY);
    const over = event.target instanceof Element ? event.target : document.body;
    const link = over.closest("a, button");
    const hidden = over.closest(".button, .glyph, .nav-floating-btn, input, textarea");
    gsap.to(cursor, {
      scale: hidden ? 0 : link ? 3.4 : 1,
      opacity: link ? .4 : 1,
      duration: .3,
      overwrite: "auto"
    });
  }, { passive: true });
  root.addEventListener("pointerleave", () => { gsap.to(cursor, { opacity: 0, duration: .2 }); });

  // Lente digital sobre as fotos: a imagem se decompõe em pontos em volta do mouse.
  $$(".show-main-image").forEach((frame) => {
    const image = $("img", frame);
    const locate = (event) => {
      const box = image.getBoundingClientRect();
      return { "--lx": `${(event.clientX - box.left) / box.width * image.offsetWidth}px`, "--ly": `${(event.clientY - box.top) / box.height * image.offsetHeight}px` };
    };
    frame.addEventListener("pointerenter", (event) => {
      image.classList.add("lente");
      gsap.set(image, locate(event));
      gsap.to(image, { "--lente": "170px", duration: .7, ease: "expo.out", overwrite: "auto" });
    });
    frame.addEventListener("pointermove", (event) => gsap.to(image, { ...locate(event), duration: .35, ease: "power2.out", overwrite: "auto" }));
    frame.addEventListener("pointerleave", () => gsap.to(image, { "--lente": "0px", duration: .5, ease: "power2.out", overwrite: "auto", onComplete: () => image.classList.remove("lente") }));
  });

  // Cartões que se inclinam em 3D, com um brilho que acompanha o mouse
  $$(".show-main, .show-type, .show-poster, .why-grid article").forEach((card) => {
    card.classList.add("inclina");
    gsap.set(card, { transformPerspective: 900 });
    const turnX = gsap.quickTo(card, "rotationX", { duration: .7, ease: "power3" }), turnY = gsap.quickTo(card, "rotationY", { duration: .7, ease: "power3" });
    card.addEventListener("pointermove", (event) => {
      const box = card.getBoundingClientRect(), x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
      turnY((x - .5) * 9); turnX((.5 - y) * 9);
      card.style.setProperty("--mx", `${x * 100}%`); card.style.setProperty("--my", `${y * 100}%`);
    });
    card.addEventListener("pointerleave", () => { turnX(0); turnY(0); });
  });

  // Botões atraídos levemente pelo ponteiro
  $$(".button:not(.button-small)").forEach((button) => {
    const x = gsap.quickTo(button, "x", { duration: .6, ease: "power3" });
    const y = gsap.quickTo(button, "y", { duration: .6, ease: "power3" });
    button.addEventListener("pointermove", (event) => {
      const box = button.getBoundingClientRect();
      x((event.clientX - box.left - box.width / 2) * .16);
      y((event.clientY - box.top - box.height / 2) * .28);
    });
    button.addEventListener("pointerleave", () => { x(0); y(0); });
  });
}


/* 08. ANIMAÇÕES DE ROLAGEM ================================================= */

// Troca o serviço em destaque: item da lista, símbolo e legenda do painel.
const services = $$(".service");
const serviceGlyph = glyphs.get($("#service-glyph"));
const serviceLabel = $("#service-label");
let activeService = 0;

function setService(index) {
  if (index === activeService) return;
  activeService = index;
  services.forEach((service, i) => {
    service.classList.toggle("is-active", i === index);
    glyphs.get($(".glyph", service)).covered = isNarrow() && i < index - 1;
  });
  serviceGlyph.set(services[index].dataset.glyph, !canAnimate);
  if (!canAnimate) serviceGlyph.draw(performance.now());

  const label = $("span", serviceLabel), name = $("h3", services[index]).textContent;
  if (canAnimate) decode(label, .7, name); else label.textContent = name;
}

// O item que cruza a linha de leitura fica ativo (mais abaixo no celular, onde os cartões se empilham).
function trackServices() {
  const line = window.innerHeight * (window.innerWidth <= 900 ? .56 : .5);
  const list = $(".service-list").getBoundingClientRect();
  if (list.bottom < 0 || list.top > window.innerHeight) return;
  let index = 0;
  services.forEach((service, i) => { if (service.getBoundingClientRect().top < line) index = i; });
  setService(index);
}
window.addEventListener("scroll", trackServices, { passive: true });

/* A escrita do NOMAN: uma única linha fina que sobe e desce como um gráfico de seno e, no caminho, vira letra.
   As letras são desenhadas em uma caixa de 100 de altura (0 em cima, 100 na base):
   "start" é onde a linha entra e cada curva é [x1, y1, x2, y2, x, y]. Todas saem pela base. */
const INK_LETTERS = {
  N: { width: 92, start: [-12, 100], curves: [
    [-3, 100, 1, 94, 2, 82], [4, 54, 8, 26, 13, 1], [27, 34, 48, 72, 68, 99], [69, 66, 74, 32, 81, -2],
    [75, 31, 71, 58, 70, 86], [70, 96, 77, 100, 92, 100]] },
  O: { width: 88, start: [8, 100], curves: [
    [20, 100, 30, 100, 42, 100], [68, 100, 88, 80, 88, 50], [88, 20, 70, 0, 46, 0], [18, 0, 0, 22, 0, 52], [0, 80, 18, 100, 42, 100], [56, 100, 66, 100, 80, 100]] },
  M: { width: 118, start: [-12, 100], curves: [
    [-3, 100, 1, 94, 2, 82], [4, 54, 8, 26, 13, 1], [22, 32, 36, 64, 50, 86], [60, 60, 74, 30, 89, 0],
    [90, 30, 92, 62, 95, 84], [97, 96, 104, 100, 118, 100]] },
  A: { width: 104, start: [-14, 100], curves: [
    [-2, 100, 4, 90, 8, 80], [20, 52, 32, 26, 44, 0], [54, 32, 64, 66, 76, 98], [74, 88, 70, 76, 66, 69],
    [50, 60, 12, 62, 6, 70], [2, 78, 26, 79, 44, 74], [66, 68, 72, 76, 76, 86], [80, 96, 90, 100, 104, 100]] }
};

// Onda entre as letras, igual em todos os trechos. As medidas são proporcionais à altura da letra.
const INK_SINE = { height: .46, period: .42 }; // altura total da onda e distância entre uma crista e outra
const INK_WAVE_VARIATION = [.58, 1.2, .76, 1.38, .66, 1.05, .88];

function createPen(size, height, x, y) {
  const points = [[x, y]], top = (height - size) / 2;
  let waveIndex = 0;
  const curve = (x1, y1, x2, y2, x3, y3) => {
    const x0 = x, y0 = y;
    for (let k = 1; k <= 40; k++) {
      const t = k / 40, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
      points.push([a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3]);
    }
    x = x3; y = y3;
  };
  const place = (left, [ux, uy]) => [left + (ux + (50 - uy) * .14) * size / 100, top + uy * size / 100]; // .14 = inclinação
  return {
    points,
    // Seno até endX: sai da base e volta a ela em um número inteiro de ondas, para emendar reto nas letras
    wave(endX) {
      const x0 = x, span = endX - x0, turns = Math.max(1, Math.round(span / (size * INK_SINE.period))), parts = turns * 60;
      for (let k = 1; k <= parts; k++) {
        const t = k / parts;
        const crest = Math.min(turns - 1, Math.floor(t * turns));
        const amplitude = INK_WAVE_VARIATION[(waveIndex + crest) % INK_WAVE_VARIATION.length];
        points.push([x0 + span * t, y - (1 - Math.cos(t * turns * 2 * Math.PI)) / 2 * size * INK_SINE.height * amplitude]);
      }
      waveIndex += turns;
      x = endX;
    },
    letter(name, left) {
      INK_LETTERS[name].curves.forEach(([x1, y1, x2, y2, x3, y3]) =>
        curve(...place(left, [x1, y1]), ...place(left, [x2, y2]), ...place(left, [x3, y3])));
    },
    entry: (name, left) => place(left, INK_LETTERS[name].start)
  };
}

// Redistribui a linha em pontos a distâncias iguais, para a escrita andar em ritmo constante.
function evenInk(raw) {
  const lengths = [0];
  for (let i = 1; i < raw.length; i++) lengths.push(lengths[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const total = lengths.at(-1), samples = Math.round(total / 3), points = [];
  for (let i = 0, k = 1; i <= samples; i++) {
    const goal = total * i / samples;
    while (k < raw.length - 1 && lengths[k] < goal) k++;
    const t = clamp((goal - lengths[k - 1]) / (lengths[k] - lengths[k - 1] || 1));
    points.push([raw[k - 1][0] + (raw[k][0] - raw[k - 1][0]) * t, raw[k - 1][1] + (raw[k][1] - raw[k - 1][1]) * t]);
  }
  // Suaviza as quinas, como faz a mão ao escrever sem levantar a caneta
  for (let pass = 0; pass < 2; pass++) {
    const copy = points.map((point) => [...point]);
    for (let i = 2; i < samples - 1; i++) for (const axis of [0, 1]) points[i][axis] = (copy[i - 2][axis] + copy[i - 1][axis] + copy[i][axis] + copy[i + 1][axis] + copy[i + 2][axis]) / 5;
  }
  return { points, samples };
}

const INK_PAD = 40; // folga em volta do desenho, em px
const INK_COLOR = "#efaebf", INK_GHOST = "#f8f5ee"; // linha escrita e linha apagada, antes da escrita

function sizeInk(canvas, width, height) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 12000 / width); // telas enormes: dentro do limite do navegador
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round((height + INK_PAD * 2) * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height + INK_PAD * 2}px`;
  canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, INK_PAD * ratio);
}

function paintInk(canvas, { points }, end, color, glow = false) {
  const c = canvas.getContext("2d");
  // Apaga a tela inteira, em qualquer zoom, para a linha sumir ao voltar a rolagem
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.restore();
  if (end < 1) return;
  c.strokeStyle = color; c.lineCap = c.lineJoin = "round";
  c.beginPath();
  for (let i = 0; i <= end; i++) c.lineTo(points[i][0], points[i][1]);
  if (glow) [[18, .05], [11, .08], [6, .14]].forEach(([width, alpha]) => { c.lineWidth = width; c.globalAlpha = alpha; c.stroke(); });
  c.lineWidth = 2.6; c.globalAlpha = 1;
  c.stroke();
}

// O nome inteiro ao longo do processo: uma letra por etapa, com o seno entre elas.
function buildProcessInk(width, height) {
  const segment = width / 5, size = Math.min(height * .76, segment * .34);
  const pen = createPen(size, height, 0, (height + size) / 2);
  [..."NOMAN"].forEach((name, i) => {
    const left = segment * i + (segment - INK_LETTERS[name].width * size / 100) * .5;
    pen.wave(pen.entry(name, left)[0]);
    pen.letter(name, left);
  });
  pen.wave(width);
  const ink = evenInk(pen.points);
  ink.steps = [0, 1, 2, 3, 4].map((i) => (i ? ink.points.findIndex(([x]) => x >= segment * i) : 0)); // onde começa cada etapa
  return ink;
}

function setupScroll() {
  const media = gsap.matchMedia();
  const processSection = $(".process");
  const steps = $$(".process-steps li");

  // As seções fixas são criadas primeiro, na ordem da página, para as medidas seguintes ficarem corretas.

  // Manifesto: as palavras se acendem e, no meio da frase, a nuvem de partículas se organiza.
  // No computador a seção fica presa; no celular a frase se acende enquanto sobe pela tela.
  const phrase = SplitText.create(".statement h2", { type: "words" });
  const lightUp = (trigger) => gsap.timeline({ scrollTrigger: { trigger: ".statement", scrub: .6, onUpdate: (self) => { manifestoReady = self.progress > .42; }, ...trigger } })
    .from(".statement .eyebrow", { opacity: 0, y: 20, duration: .2 })
    .fromTo(phrase.words, { opacity: .14 }, { opacity: 1, duration: .25, stagger: .11, ease: "none" }, .1)
    .from(".statement-lines span", { opacity: 0, y: 30, duration: .35, stagger: .16 }, "-=.1")
    .to({}, { duration: .3 });
  media.add("(min-width: 901px)", () => { lightUp({ start: "top top", end: "+=130%", pin: true }); });
  media.add("(max-width: 900px)", () => { lightUp({ trigger: ".statement-content", start: "top 80%", end: "top 18%" }); });

  // Processo no computador: trilho horizontal guiado pela linha.
  media.add("(min-width: 901px) and (min-height: 620px)", () => {
    processSection.classList.add("is-horizontal");
    const track = $(".process-track"), draw = $(".process-draw"), dot = $(".process-dot");
    const live = $(".process-ink"), ghost = $(".process-ink-base");
    let ink, trackWidth, travel, viewport, painted;

    const measure = () => {
      viewport = processSection.clientWidth;
      const width = track.offsetWidth, height = draw.clientHeight;
      travel = width - viewport + 2 * parseFloat(getComputedStyle($(".showcase")).paddingLeft); // mesma margem lateral
      if (ink && width === trackWidth && height === ink.height) return;
      trackWidth = width;
      ink = buildProcessInk(width, height);
      ink.height = height;
      [live, ghost].forEach((canvas) => sizeInk(canvas, width, height));
      paintInk(ghost, ink, ink.samples, INK_GHOST);
      painted = 0;
    };

    const state = { t: 0 };
    const render = () => {
      const index = Math.round(state.t * ink.samples), [x, y] = ink.points[index];
      if (index !== painted) {
        paintInk(live, ink, index, INK_COLOR, true);
        painted = index;
      }
      gsap.set(dot, { x, y });
      // O trilho só anda quando o ponto passa do meio da tela.
      gsap.set(track, { x: -clamp(state.t * trackWidth - viewport * .42, 0, travel) });
      steps.forEach((step, i) => step.classList.toggle("is-active", index >= ink.steps[i]));
    };

    measure();
    render();
    gsap.to(state, {
      t: 1,
      ease: "none",
      onUpdate: render,
      scrollTrigger: {
        trigger: ".process-pin", start: "top top", end: () => `+=${travel * 1.5}`,
        pin: true, scrub: .7, invalidateOnRefresh: true, onRefreshInit: measure, onRefresh: () => { measure(); render(); }
      }
    });

    return () => {
      processSection.classList.remove("is-horizontal");
      gsap.set([track, dot], { clearProps: "transform" });
      steps.forEach((step) => step.classList.remove("is-active"));
    };
  });

  // Processo no celular: linha vertical.
  media.add("(max-width: 900px), (max-height: 619px)", () => {
    const draw = $(".process-draw"), dot = $(".process-dot");
    const state = { t: 0 };
    processSection.classList.add("has-ink");
    // Cada etapa ganha a sua letra, escrita quando o ponto passa por ela.
    const letters = steps.map((step, i) => {
      const box = document.createElement("div");
      box.className = "step-ink";
      box.setAttribute("aria-hidden", "true");
      box.innerHTML = '<canvas class="process-ink-base"></canvas><canvas class="process-ink"></canvas>';
      step.append(box);
      return { step, box, ghost: box.firstChild, live: box.lastChild, name: "NOMAN"[i], painted: -1 };
    });
    const write = () => letters.forEach((item) => {
      const passed = dot.getBoundingClientRect().top - item.box.getBoundingClientRect().top;
      const index = Math.round(clamp((passed + 70) / (item.box.offsetHeight + 60)) * item.ink.samples);
      if (index === item.painted) return;
      paintInk(item.live, item.ink, index, INK_COLOR, true);
      item.painted = index;
    });
    const measure = () => {
      letters.forEach((item) => {
        const width = Math.min(item.step.clientWidth - parseFloat(getComputedStyle(item.step).paddingLeft), 420), size = 100;
        if (item.width === width) return;
        item.width = width;
        const left = item.name === "O" ? 8 : 20, pen = createPen(size, size, ...createPen(size, size).entry(item.name, left));
        pen.letter(item.name, left);
        pen.wave(width - 4);
        item.ink = evenInk(pen.points);
        [item.live, item.ghost].forEach((canvas) => sizeInk(canvas, width, size));
        paintInk(item.ghost, item.ink, item.ink.samples, INK_GHOST);
        item.painted = -1;
      });
      write();
    };
    measure();
    gsap.to(state, {
      t: 1,
      ease: "none",
      onUpdate: () => {
        draw.style.setProperty("--avanco", state.t);
        gsap.set(dot, { y: state.t * draw.clientHeight });
        write();
      },
      scrollTrigger: { trigger: ".process-track", start: "top 60%", end: "bottom 60%", scrub: .5, onRefresh: measure }
    });
    return () => {
      letters.forEach(({ box }) => box.remove());
      processSection.classList.remove("has-ink");
      gsap.set(dot, { clearProps: "transform" });
    };
  });

  // Serviços no celular: o cartão de trás recua enquanto o próximo o cobre.
  media.add("(max-width: 900px) and (min-height: 521px)", () => {
    services.slice(0, -1).forEach((card, i) => gsap.to(card, {
      scale: .92, ease: "none",
      scrollTrigger: { trigger: services[i + 1], start: "top bottom", end: "top 12%", scrub: true }
    }));
  });

  // Sobre: a leitura biométrica termina com a marca reconhecida.
  const reading = { value: 0 };
  gsap.to(reading, {
    value: 100, duration: 3.4, ease: "power1.inOut",
    onUpdate: () => { $("#scan-value").textContent = `${Math.round(reading.value)}%`; },
    onComplete: () => { $(".scanner").classList.add("is-done"); decode($("#scan-text"), .9, "Identidade reconhecida"); },
    scrollTrigger: { trigger: ".about .palco", start: "top 65%", once: true }
  });

  // Faixa: anda sozinha, acelera e inverte junto com a rolagem.
  const marquee = gsap.to(".marquee-track", { xPercent: -50, duration: 32, ease: "none", repeat: -1 });
  marquee.totalTime(marquee.duration() * 50); // folga para também andar para trás
  const speed = { value: 1 };
  ScrollTrigger.create({
    trigger: ".brand-marquee",
    onUpdate: (self) => {
      const direction = self.direction || 1;
      gsap.killTweensOf(speed);
      speed.value = direction * (1 + Math.min(Math.abs(self.getVelocity()) / 260, 7));
      marquee.timeScale(speed.value);
      gsap.to(speed, { value: direction, duration: 1.1, ease: "power2.out", onUpdate: () => marquee.timeScale(speed.value) });
    }
  });

  // Sobre: a frase que "apenas aparece" se desfaz em pontos.
  const fade = $(".about-fade");
  gsap.from(".about h2", { y: 60, autoAlpha: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".about h2", start: "top 85%" } });
  fade.style.setProperty("--cell", "6px");
  gsap.fromTo(fade, { "--dot": "4.6px" }, {
    "--dot": "1.5px",
    ease: "none",
    scrollTrigger: {
      trigger: ".about h2", start: "top 38%", end: "bottom 38%", scrub: .4,
      onToggle: (self) => fade.classList.toggle("halftone", self.isActive || self.progress > 0)
    }
  });

  // Títulos: cada linha sobe por trás de uma máscara.
  $$(".split").forEach((title) => {
    SplitText.create(title, {
      type: "lines", mask: "lines", linesClass: "linha", autoSplit: true,
      onSplit: (split) => gsap.from(split.lines, {
        yPercent: 130, rotation: 2.5, transformOrigin: "0 100%", duration: 1.2, ease: "expo.out", stagger: .1,
        scrollTrigger: { trigger: title, start: "top 86%", once: true }
      })
    });
  });

  // Textos de apoio
  gsap.set(".reveal", { opacity: 0, y: 30 });
  ScrollTrigger.batch(".reveal", {
    start: "top 90%", once: true,
    onEnter: (items) => { items.filter((item) => item.matches(".eyebrow")).forEach((item) => decode(item)); gsap.to(items, { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: .09, clearProps: "transform" }); }
  });

  // Vitrine
  const showImage = $(".show-main-image");
  showImage.classList.add("halftone");
  ScrollTrigger.create({ trigger: ".showcase-grid", start: "top 72%", once: true, onEnter: () => halftone(showImage, { cell: 26, duration: 1.7 }) });
  gsap.fromTo(".show-main-image img", { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".show-main", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.from([".show-type", ".show-poster"], { clipPath: "inset(100% 0 0 0 round 20px)", duration: 1.3, ease: "expo.inOut", stagger: .14, scrollTrigger: { trigger: ".showcase-grid", start: "top 72%" } });
  gsap.from(".type-letter", { y: 420, opacity: 0, duration: 1.2, ease: "expo.out", stagger: .09, delay: .55, scrollTrigger: { trigger: ".showcase-grid", start: "top 72%" } });
  gsap.timeline({ scrollTrigger: { trigger: ".show-poster", start: "top bottom", end: "bottom top", scrub: .8 } })
    .fromTo(".poster-dot", { yPercent: -45, xPercent: 12 }, { yPercent: 105, xPercent: -75, ease: "sine.inOut" }, 0)
    .fromTo(".show-poster strong b", { xPercent: (i) => [38, -12, 14][i] }, { xPercent: (i) => [-6, 12, -10][i], ease: "none" }, 0);

  // Diferenciais (os símbolos se formam sozinhos ao entrar na tela)
  gsap.from(".why-grid h3, .why-grid p", { autoAlpha: 0, y: 26, duration: 1, ease: "power3.out", stagger: .07, scrollTrigger: { trigger: ".why-grid", start: "top 70%" } });

  // Chamada: um pulso atravessa os anéis de som quando a seção chega.
  ScrollTrigger.create({ trigger: ".cta", start: "top 25%", onEnter: () => world?.shock(innerWidth / 2, innerHeight / 2, 1.2) });

  window.addEventListener("load", () => ScrollTrigger.refresh());
}

// Rolagem suave (somente se a biblioteca carregou e há mouse; no toque, vale a rolagem do aparelho)
let lenis = null;
if (canAnimate && finePointer && window.Lenis) {
  lenis = new Lenis({ lerp: .11, anchors: true });
  root.style.scrollBehavior = "auto";
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// Ao recarregar, o navegador pode restaurar a rolagem antiga depois que a abertura já começou.
// Enquanto ela estiver na tela, a página fica no topo, onde o hero vai aparecer.
function holdTop() {
  if (!root.classList.contains("intro-active") || !window.scrollY) return;
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo({ top: 0, behavior: "instant" });
}

async function start() {
  // Uma recarga sempre começa no topo; links diretos continuam acessíveis.
  const reloaded = performance.getEntriesByType("navigation")[0]?.type === "reload";
  if (reloaded) window.scrollTo({ top: 0, behavior: "instant" });
  // Se o carregamento demorou e a proteção já liberou o site, a abertura não volta a cobri-lo.
  const introPending = Boolean(introScreen) && root.classList.contains("intro-active");
  const showIntro = introPending && (reloaded || (!location.hash && window.scrollY < 80));
  if (showIntro) { prepareHero(); window.addEventListener("scroll", holdTop, { passive: true }); }
  else { root.classList.remove("intro-active"); introScreen?.remove(); }

  const candidate = new World($("#mundo"));
  if (candidate.ok) {
    world = candidate;
    world.theme("noite", true);
    root.classList.add("has-world");
    // Se o navegador desligar o WebGL no meio da visita, o site volta à versão sem 3D.
    $("#mundo").addEventListener("webglcontextlost", (event) => {
      event.preventDefault(); // pede ao navegador para devolver o WebGL depois
      world.lost = true;
      root.classList.remove("has-world");
      window.dispatchEvent(new Event("resize"));
      ScrollTrigger.refresh();
    });
    // Comum no celular ao voltar de outro aplicativo: o mundo é refeito e a página continua.
    $("#mundo").addEventListener("webglcontextrestored", () => {
      if (!world.build()) return;
      world.lost = false;
      root.classList.add("has-world");
      ScrollTrigger.refresh();
    });
    setupVoice();
  }

  if (world) {
    const first = showIntro ? "voz" : "nuvem";
    world.pair(first, first);
    directWorld();
    let last = performance.now();
    gsap.ticker.add(() => {
      const now = performance.now(), elapsed = (now - last) / 1000, delta = Math.min(elapsed, .05);
      last = now;
      if (world.lost) return;
      if (now > 6000) world.watchPace(elapsed); // depois do carregamento, que sempre engasga
      directWorld();
      world.update(now / 1000, delta);
    });
    if (finePointer) {
      window.addEventListener("pointermove", (event) => {
        const { mouse } = world;
        mouse.x = event.clientX - world.width / 2; mouse.y = world.view / 2 - event.clientY;
        mouse.nx = event.clientX / world.width - .5; mouse.ny = event.clientY / world.view - .5;
        if (!mouse.target) { mouse.lx = mouse.x; mouse.ly = mouse.y; }
        mouse.target = 1;
      }, { passive: true });
      root.addEventListener("pointerleave", () => { world.mouse.target = 0; });
    }
    if (touchScreen) {
      // O dedo empurra as partículas, mesmo durante a rolagem.
      const follow = ({ touches: [touch] }) => {
        const { mouse } = world;
        mouse.x = touch.clientX - world.width / 2; mouse.y = world.view / 2 - touch.clientY;
        if (!mouse.target) { mouse.lx = mouse.x; mouse.ly = mouse.y; }
        mouse.target = 1;
      };
      const release = () => { world.mouse.target = 0; };
      window.addEventListener("touchstart", follow, { passive: true });
      window.addEventListener("touchmove", follow, { passive: true });
      window.addEventListener("touchend", release, { passive: true });
      window.addEventListener("touchcancel", release, { passive: true });
      // Inclinar o aparelho gira a cena. No iPhone isso exigiria um pedido de permissão, então fica de fora.
      if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) {
        window.addEventListener("deviceorientation", ({ beta, gamma }) => {
          if (beta === null || gamma === null) return;
          const { mouse } = world;
          mouse.nx += (clamp(gamma / 50, -.6, .6) - mouse.nx) * .07;
          mouse.ny += (clamp((beta - 45) / 70, -.6, .6) - mouse.ny) * .07;
        });
      }
    }
    // Cada clique solta uma onda pelas partículas.
    window.addEventListener("click", (event) => { if (event.clientX) world.shock(event.clientX, event.clientY, .9); });
  }

  if (showIntro) runIntro();
  if (world) logoShape(candidate.count).then((shape) => { candidate.logo = shape; if (!candidate.lost) candidate.add("logo", shape); }).catch(() => {});
  try { setupScroll(); } catch (error) { console.error("Não foi possível iniciar uma animação da página:", error); }
  if (location.hash) $(location.hash)?.scrollIntoView({ behavior: "auto" });
}

if (canAnimate) start().catch(error => {
  console.error("Não foi possível iniciar as animações:", error);
  releaseIntro();
  if (world) world.manual = false; // devolve as partículas ao controle da página
  gsap.set([heroParts.lines, heroParts.soft, ".site-header"], { clearProps: "all" });
  lenis?.start();
});
else if (root.classList.contains("intro-active") && introScreen) {
  root.classList.add("intro-fallback");
  const closeIntro = releaseIntro;
  $("#intro-skip").hidden = false;
  $("#intro-skip").addEventListener("click", closeIntro, { once: true });
  setTimeout(closeIntro, 3500);
} else introScreen?.remove();


/* 09. FORMULÁRIO =========================================================== */
const contactForm = $("#contact-form");
contactForm.addEventListener("submit", (event) => {
  event.preventDefault();

  // FormData coleta os valores preenchidos pelo visitante.
  const data = new FormData(contactForm);
  const field = (name) => (data.get(name) || "").trim();
  const name = field("nome"), company = field("empresa");

  // E-mail oficial da NOMAN para receber as mensagens.
  const recipientEmail = "contato@noman.com.br";
  const subject = `Contato via site NOMAN — ${name}${company ? ` (${company})` : ""}`;
  const body = `Olá, NOMAN!\n\n` +
    `Nome: ${name}\n` +
    `Empresa: ${company || "Não informada"}\n` +
    `E-mail: ${field("email")}\n` +
    `Telefone: ${field("telefone") || "Não informado"}\n\n` +
    `Mensagem / Desafio:\n${field("mensagem")}\n`;

  $(".form-note", contactForm).textContent = "Abrindo seu aplicativo de e-mail para envio...";

  // Abre o cliente de e-mail padrão do visitante com a mensagem preenchida.
  window.location.href = `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
