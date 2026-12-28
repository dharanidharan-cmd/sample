'use strict';

/**
 * G0040: Platform Painter
 * Core engine foundation (single-screen canvas, pixel renderer, scene lifecycle).
 * Gameplay systems are intentionally deferred for future expansion.
 */

/* -------------------------------------------------------------------------- */
/* 1. Configuration & Modern Pixel-Art Palette                                */
/* -------------------------------------------------------------------------- */

const CONFIG = Object.freeze({
  GAME_ID: 'G0040',
  TITLE: 'PLATFORM PAINTER',
  WIDTH: 512,
  HEIGHT: 288,
  TILE_SIZE: 16,
  GRID_COLS: 32,
  GRID_ROWS: 18,
  ASPECT_RATIO: 16 / 9,
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.1,
});

const PALETTE = Object.freeze({
  bgDeep: '#121624',
  bgMid: '#181e30',
  bgGrid: '#202840',
  bgHorizon: '#252f4a',
  panelBg: '#141928',
  panelInset: '#1c2338',
  panelBorder: '#3b486b',
  panelHighlight: '#596b99',
  tileShadow: '#1e2538',
  tileBody: '#2b3550',
  tileTop: '#415075',
  tileRim: '#6276a6',
  textPrimary: '#f4f7ff',
  textSecondary: '#9aa8cc',
  textMuted: '#657399',
  shadowInk: '#090c14',
  paintSwatches: Object.freeze([
    '#ff5d73', // Coral
    '#ffbe4f', // Amber
    '#4ae3b5', // Mint
    '#4cc9ff', // Cyan
    '#9d7dff', // Violet
  ]),
});

/* -------------------------------------------------------------------------- */
/* 2. Built-In 5x7 Pixel Bitmap Font                                          */
/* -------------------------------------------------------------------------- */

const PIXEL_FONT_5X7 = Object.freeze({
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
});

/* -------------------------------------------------------------------------- */
/* 3. Pixel Display & Drawing Primitives                                      */
/* -------------------------------------------------------------------------- */

class PixelDisplay {
  /**
   * Manages the fixed-resolution pixel-art canvas and responsive bounds.
   * @param {HTMLCanvasElement} canvas
   * @param {number} width
   * @param {number} height
   */
  constructor(canvas, width, height) {
    this.canvas = canvas;
    this.width = width;
    this.height = height;

    this.canvas.width = width;
    this.canvas.height = height;

    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) {
      throw new Error('Could not acquire 2D rendering context.');
    }

    this.ctx.imageSmoothingEnabled = false;
    this.metrics = {
      clientWidth: width,
      clientHeight: height,
      scaleX: 1,
      scaleY: 1,
    };

    this._onResize = this.updateMetrics.bind(this);
    window.addEventListener('resize', this._onResize);
    this.updateMetrics();
  }

  updateMetrics() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.metrics.clientWidth = rect.width;
      this.metrics.clientHeight = rect.height;
      this.metrics.scaleX = rect.width / this.width;
      this.metrics.scaleY = rect.height / this.height;
    }
    this.ctx.imageSmoothingEnabled = false;
  }

  /**
   * Maps browser client coordinates into logical canvas pixel coordinates.
   * Prepared for future pointer/painting tools.
   */
  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = Math.floor(((clientX - rect.left) / rect.width) * this.width);
    const y = Math.floor(((clientY - rect.top) / rect.height) * this.height);
    return { x, y };
  }

  clear(color = PALETTE.bgDeep) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  rect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  strokeRect(x, y, w, h, color) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    this.ctx.fillStyle = color;
    this.ctx.fillRect(rx, ry, rw, 1);
    this.ctx.fillRect(rx, ry + rh - 1, rw, 1);
    this.ctx.fillRect(rx, ry, 1, rh);
    this.ctx.fillRect(rx + rw - 1, ry, 1, rh);
  }

  drawPanel(x, y, w, h, options = {}) {
    const {
      bg = PALETTE.panelBg,
      border = PALETTE.panelBorder,
      highlight = PALETTE.panelHighlight,
      shadow = PALETTE.shadowInk,
    } = options;

    this.rect(x + 2, y + 2, w, h, shadow);
    this.rect(x, y, w, h, bg);
    this.strokeRect(x, y, w, h, border);
    this.rect(x + 1, y + 1, w - 2, 1, highlight);
  }

  measureText(text, scale = 1, spacing = 1) {
    if (!text) return 0;
    const glyphW = 5 * scale;
    const step = glyphW + spacing * scale;
    return text.length * step - spacing * scale;
  }

  drawText(text, x, y, options = {}) {
    const {
      scale = 1,
      spacing = 1,
      color = PALETTE.textPrimary,
      shadowColor = null,
      align = 'left',
    } = options;

    const normalized = String(text).toUpperCase();
    const totalWidth = this.measureText(normalized, scale, spacing);

    let startX = Math.round(x);
    if (align === 'center') {
      startX = Math.round(x - totalWidth / 2);
    } else if (align === 'right') {
      startX = Math.round(x - totalWidth);
    }

    const startY = Math.round(y);
    const step = (5 + spacing) * scale;

    if (shadowColor) {
      this._drawGlyphRun(normalized, startX + scale, startY + scale, scale, step, shadowColor);
    }
    this._drawGlyphRun(normalized, startX, startY, scale, step, color);
  }

  _drawGlyphRun(text, startX, startY, scale, step, color) {
    this.ctx.fillStyle = color;
    for (let i = 0; i < text.length; i++) {
      const glyph = PIXEL_FONT_5X7[text[i]] || PIXEL_FONT_5X7[' '];
      const gx = startX + i * step;

      for (let row = 0; row < glyph.length; row++) {
        const line = glyph[row];
        for (let col = 0; col < line.length; col++) {
          if (line[col] === '1') {
            this.ctx.fillRect(
              gx + col * scale,
              startY + row * scale,
              scale,
              scale
            );
          }
        }
      }
    }
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
  }
}

/* -------------------------------------------------------------------------- */
/* 4. Input Manager Scaffold (Ready for Future Controls)                      */
/* -------------------------------------------------------------------------- */

class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.keysPressed = new Set();
    this.keysReleased = new Set();
    this._attached = false;

    this._handleKeyDown = (event) => {
      if (!this.keysDown.has(event.code)) {
        this.keysPressed.add(event.code);
      }
      this.keysDown.add(event.code);
    };

    this._handleKeyUp = (event) => {
      this.keysDown.delete(event.code);
      this.keysReleased.add(event.code);
    };

    this._handleBlur = () => {
      this.keysDown.clear();
      this.keysPressed.clear();
      this.keysReleased.clear();
    };
  }

  attach() {
    if (this._attached) return;
    window.addEventListener('keydown', this._handleKeyDown);
    window.addEventListener('keyup', this._handleKeyUp);
    window.addEventListener('blur', this._handleBlur);
    this._attached = true;
  }

  detach() {
    if (!this._attached) return;
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
    window.removeEventListener('blur', this._handleBlur);
    this._attached = false;
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.keysPressed.has(code);
  }

  endFrame() {
    this.keysPressed.clear();
    this.keysReleased.clear();
  }
}

/* -------------------------------------------------------------------------- */
/* 5. Scene Architecture (Extensible for Title, Levels, Overlays)             */
/* -------------------------------------------------------------------------- */

class BaseScene {
  enter(_context) {}
  exit() {}
  update(_dt, _context) {}
  render(_display) {}
}

class SceneManager {
  constructor(context) {
    this.context = context;
    this.current = null;
  }

  setScene(nextScene) {
    if (this.current) {
      this.current.exit();
    }
    this.current = nextScene;
    if (this.current) {
      this.current.enter(this.context);
    }
  }

  update(dt) {
    if (this.current) {
      this.current.update(dt, this.context);
    }
  }

  render(display) {
    if (this.current) {
      this.current.render(display);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* 6. Foundation Showcase Scene (Non-Playable Canvas Setup)                   */
/* -------------------------------------------------------------------------- */

class CanvasSetupScene extends BaseScene {
  constructor() {
    super();
    this.elapsed = 0;
    this.motes = [
      { x: 48, y: 64, size: 2, speed: 6, color: PALETTE.paintSwatches[0], phase: 0.2 },
      { x: 112, y: 210, size: 2, speed: 4, color: PALETTE.paintSwatches[2], phase: 1.4 },
      { x: 400, y: 74, size: 2, speed: 5, color: PALETTE.paintSwatches[3], phase: 2.3 },
      { x: 458, y: 196, size: 2, speed: 7, color: PALETTE.paintSwatches[1], phase: 3.1 },
      { x: 84, y: 142, size: 1, speed: 3, color: PALETTE.paintSwatches[4], phase: 4.5 },
      { x: 430, y: 136, size: 1, speed: 3, color: PALETTE.paintSwatches[0], phase: 5.0 },
    ];
  }

  update(dt) {
    this.elapsed += dt;
  }

  render(display) {
    const w = display.width;
    const h = display.height;
    const tile = CONFIG.TILE_SIZE;

    // 1. Clean twilight backdrop + subtle 16x16 studio grid
    display.clear(PALETTE.bgDeep);
    display.rect(0, Math.floor(h * 0.62), w, h, PALETTE.bgMid);
    display.rect(0, Math.floor(h * 0.62), w, 1, PALETTE.bgHorizon);

    for (let gx = tile; gx < w; gx += tile) {
      display.rect(gx, 0, 1, h, PALETTE.bgGrid);
    }
    for (let gy = tile; gy < h; gy += tile) {
      display.rect(0, gy, w, 1, PALETTE.bgGrid);
    }

    // 2. Subtle floating pixel motes
    for (const mote of this.motes) {
      const bob = Math.round(Math.sin(this.elapsed * 1.5 + mote.phase) * 3);
      display.rect(mote.x, mote.y + bob, mote.size, mote.size, mote.color);
    }

    // 3. Static decorative pixel-art platform framing (no gameplay/collision yet)
    this._drawStageBorders(display);

    // 4. Center title card
    const cardW = 336;
    const cardH = 128;
    const cardX = Math.floor((w - cardW) / 2);
    const cardY = Math.floor((h - cardH) / 2) - 4;

    display.drawPanel(cardX, cardY, cardW, cardH);

    // Paint swatch accent strip across top of card
    const swatchW = 56;
    const swatchGap = 4;
    const stripTotalW = PALETTE.paintSwatches.length * swatchW + (PALETTE.paintSwatches.length - 1) * swatchGap;
    const stripStartX = Math.floor(w / 2 - stripTotalW / 2);
    const stripY = cardY + 14;

    PALETTE.paintSwatches.forEach((color, idx) => {
      const sx = stripStartX + idx * (swatchW + swatchGap);
      display.rect(sx, stripY, swatchW, 6, color);
      display.rect(sx, stripY, swatchW, 1, PALETTE.textPrimary);
    });

    // Game ID & Title
    display.drawText(CONFIG.GAME_ID, w / 2, cardY + 32, {
      scale: 2,
      color: PALETTE.paintSwatches[3],
      shadowColor: PALETTE.shadowInk,
      align: 'center',
    });

    display.drawText(CONFIG.TITLE, w / 2, cardY + 56, {
      scale: 3,
      color: PALETTE.textPrimary,
      shadowColor: PALETTE.shadowInk,
      align: 'center',
    });

    // Divider line
    display.rect(cardX + 20, cardY + 86, cardW - 40, 1, PALETTE.panelBorder);

    // Canvas / architecture status readout
    display.drawText('SINGLE-SCREEN 16:9 CANVAS READY', w / 2, cardY + 96, {
      scale: 1,
      color: PALETTE.textSecondary,
      align: 'center',
    });

    display.drawText('512X288 PIXEL BUFFER // AWAITING GAMEPLAY', w / 2, cardY + 109, {
      scale: 1,
      color: PALETTE.textMuted,
      align: 'center',
    });
  }

  _drawStageBorders(display) {
    const w = display.width;
    const h = display.height;
    const tile = CONFIG.TILE_SIZE;

    // Bottom pixel-art floor strip (1 tile tall)
    const floorY = h - tile;
    for (let x = 0; x < w; x += tile) {
      display.rect(x, floorY, tile, tile, PALETTE.tileBody);
      display.rect(x, floorY, tile, 3, PALETTE.tileTop);
      display.rect(x, floorY, tile, 1, PALETTE.tileRim);
      display.rect(x + tile - 1, floorY + 3, 1, tile - 3, PALETTE.tileShadow);
    }

    // Left & right static decorative stepped platforms with paint trim
    this._drawStaticPlatform(display, 16, 208, 4, PALETTE.paintSwatches[0]);
    this._drawStaticPlatform(display, 32, 112, 3, PALETTE.paintSwatches[3]);
    this._drawStaticPlatform(display, w - 80, 208, 4, PALETTE.paintSwatches[2]);
    this._drawStaticPlatform(display, w - 80, 112, 3, PALETTE.paintSwatches[1]);

    // Top-left & top-right minimal pixel corner brackets
    display.rect(8, 8, 12, 2, PALETTE.panelBorder);
    display.rect(8, 8, 2, 12, PALETTE.panelBorder);
    display.rect(w - 20, 8, 12, 2, PALETTE.panelBorder);
    display.rect(w - 10, 8, 2, 12, PALETTE.panelBorder);
  }

  _drawStaticPlatform(display, x, y, tileCount, paintAccent) {
    const width = tileCount * CONFIG.TILE_SIZE;
    const height = CONFIG.TILE_SIZE;

    display.rect(x + 2, y + 2, width, height, PALETTE.shadowInk);
    display.rect(x, y, width, height, PALETTE.tileBody);
    display.rect(x, y, width, 3, PALETTE.tileTop);
    display.rect(x, y, width, 2, paintAccent);

    for (let i = 1; i < tileCount; i++) {
      display.rect(x + i * CONFIG.TILE_SIZE, y + 3, 1, height - 3, PALETTE.tileShadow);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* 7. Main Game Controller & Fixed-Timestep Loop                              */
/* -------------------------------------------------------------------------- */

class Game {
  constructor(canvas) {
    this.display = new PixelDisplay(canvas, CONFIG.WIDTH, CONFIG.HEIGHT);
    this.input = new InputManager();

    // Shared context object passed to scenes and future subsystems (world, audio, paint, etc.)
    this.context = {
      config: CONFIG,
      palette: PALETTE,
      display: this.display,
      input: this.input,
      systems: {},
    };

    this.scenes = new SceneManager(this.context);
    this.running = false;
    this.rafId = 0;
    this._lastTimestamp = 0;
    this._accumulator = 0;
    this._tick = this._loop.bind(this);
  }

  init() {
    this.input.attach();
    this.scenes.setScene(new CanvasSetupScene());
    this.start();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    window.cancelAnimationFrame(this.rafId);
  }

  _loop(timestamp) {
    if (!this.running) return;

    const rawDt = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    const frameDt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_FRAME_DT);

    this._accumulator += frameDt;
    while (this._accumulator >= CONFIG.FIXED_DT) {
      this.scenes.update(CONFIG.FIXED_DT);
      this.input.endFrame();
      this._accumulator -= CONFIG.FIXED_DT;
    }

    this.scenes.render(this.display);
    this.rafId = window.requestAnimationFrame(this._tick);
  }
}

/* -------------------------------------------------------------------------- */
/* 8. Bootstrap                                                               */
/* -------------------------------------------------------------------------- */

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Missing #game-canvas element.');
  }

  const game = new Game(canvas);
  game.init();

  // Expose instance for debugging or future inspection
  window.G0040 = game;
});
