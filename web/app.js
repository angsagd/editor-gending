/* GND Bali — Editor Notasi Gending Bali (versi web)
 * Reimplementasi dari editorNotasiGendingBali.exe (C# WinForms, 2014).
 * Format berkas .gnd kompatibel: "<id>-<nada><oktaf><durasi><gantungan> ...;<judul>;<Pelog|Slendro|Gambangan>[;<tanda>]"
 * (bagian ke-4 hanya ditulis bila ada tanda kempli/kempur/gong atau tanda ulang).
 */
(() => {
  'use strict';

  // ---------- konstanta ----------
  const Q = [1, 2, 3, 4, 6, 8, 12, 16];                 // durasi dalam 1/4 ketukan
  const DUR_LABEL = ['1/4', '1/2', '3/4', '1', '1.5', '2', '3', '4'];
  const NAMES = { a: 'dang', i: 'ding', o: 'dong', e: 'deng', u: 'dung', w: 'deung', y: 'daing', s: 'spasi' };
  const NOTE_KEYS = ['a', 'i', 'o', 'e', 'u', 'w', 'y', 's'];
  // nada pemero laras Gambangan (pelog saih pitu): deung = suku ilut, daing = pepet
  // (Kusuma, Sudirga & Diana Putra, Pensi ISI Denpasar, Tabel 1; bersumber Rembang 1985)
  const PEMERO = ['w', 'y'];
  // Pintasan huruf: satu baris keyboard per oktaf (q.. tinggi, a.. sedang, z.. rendah), urut seperti
  // tombol nada (ding, dong, deng, [deung], dung, dang, [daing]); p = spasi di semua oktaf.
  const NOTE_ORDER = { Pelog: ['i', 'o', 'e', 'u', 'a'], Slendro: ['i', 'o', 'e', 'u', 'a'],
    Gambangan: ['i', 'o', 'e', 'w', 'u', 'a', 'y'] };
  const KEY_ROWS = { 4: 'qwertyu', 3: 'asdfghj', 2: 'zxcvbnm' };
  const SPACE_KEY = 'p';
  const noteKey = (laras, n, o) => (n === 's' ? SPACE_KEY : KEY_ROWS[o][NOTE_ORDER[laras].indexOf(n)] || '');
  // huruf -> {n, o}; null bila bukan pintasan nada, {n: null} bila hanya ada di Gambangan
  function keyNote(laras, k) {
    if (k === SPACE_KEY) return { n: 's' };
    for (const o of [4, 3, 2]) {
      const j = KEY_ROWS[o].indexOf(k);
      if (j >= 0) return { n: NOTE_ORDER[laras][j] || null, o };
    }
    return null;
  }
  const LARAS = ['Pelog', 'Slendro', 'Gambangan'];
  const normLaras = (x) => LARAS.find((l) => l.toLowerCase() === String(x).trim().toLowerCase()) || 'Pelog';
  const hasPemero = (notes) => notes.some((n) => PEMERO.includes(n.n));
  // Tiga register (Rai, "Tabuh Telu Pegongan", hlm. xviii; Suharta & Yulianti 2011, ISI Denpasar):
  // pengangkep ageng / oktaf rendah = titik di bawah, tengah / sedang = tanpa tanda,
  // pengangkep alit / oktaf tinggi = titik di atas. Kode oktaf di berkas tetap 2, 3, 4 (kompatibel
  // dengan aplikasi asli); oktaf 1 dan 5 versi lama (2 titik) disesuaikan ke 2 dan 4 saat dibuka.
  const OCT_MIN = 2, OCT_MAX = 4;
  const OCT_SUFFIX = { 2: 'B1', 3: '', 4: 'A1' };
  const OCT_NAME = { 2: 'rendah', 3: 'sedang', 4: 'tinggi' };
  const clampOct = (o) => Math.min(OCT_MAX, Math.max(OCT_MIN, o));
  const LINE_Q = 32;            // 8 ketukan per baris
  const BEAT_W = 100;           // lebar 1 ketukan (px)
  const QW = 23;                // jarak 1/4 ketukan di dalam ketukan (sisa = jarak antarketukan)
  const X0 = 31;                // margin kiri
  const TOP = 132;              // y baris pertama
  const LINE_H = 100;
  const GW = 21, GH = 38;       // ukuran glyph
  const SHEET_W = 862;
  // tempo dalam BPM (ketukan per menit). Versi ≤1.3 menyimpan tempoMs (ms per ketukan, 750–2000).
  const BPM_MIN = 30, BPM_MAX = 120, BPM_STEP = 5, BPM_STD = 60;
  const bpmFrom = (o) => {
    if (Number.isInteger(o.bpm) && o.bpm >= BPM_MIN && o.bpm <= BPM_MAX) return o.bpm;
    if (Number.isInteger(o.tempoMs) && o.tempoMs > 0) {
      const b = Math.round(60000 / o.tempoMs);
      if (b >= BPM_MIN && b <= BPM_MAX) return b;
    }
    return null;
  };
  const APP_VERSION = '1.6.0';           // versi web: samakan dengan version.json dan ?v= di index.html (desktop punya nomor sendiri di desktop/package.json)
  const STORE_KEY = 'gnd-web-draft-v1';
  const THEME_KEY = 'gnd-web-theme-v1';     // dibaca juga oleh skrip kecil di <head> index.html
  const BERKAS_KEY = 'gnd-web-berkas-v1';   // daftar berkas (terpisah dari draf)
  // Tanda kolotomik (Rai, "Tabuh Telu Pegongan", ISI Denpasar, hlm. xix):
  // kempli "–" dan kempur "+" ditaruh di atas nada; nada jatuhnya gong ditulis dalam kurung.
  const MARKS = ['', 'kempli', 'kempur', 'gong'];          // urutan tombol/suara: 1 kempli, 2 kempur, 3 gong
  // Tanda kolotomik disimpan sebagai bitmask m: 1 kempli, 2 kempur, 4 gong, boleh digabung.
  // Data versi ≤1.3 memakai k (0–3, satu tanda saja, 3 = gong); diubah lewat LEGACY_K.
  const MARK_BIT = [0, 1, 2, 4];
  const LEGACY_K = [0, 1, 2, 4];
  const markBits = (x) => (Number.isInteger(x.m) ? x.m : LEGACY_K[x.k || 0] || 0);
  const markList = (m) => [1, 2, 3].filter((i) => m & MARK_BIT[i]);     // indeks MARKS yang aktif
  const cleanNote = (x) => ({ n: x.n, o: x.o, d: x.d, g: x.g, m: markBits(x), r: x.r || 0 });
  const MARK_CODE = ['', 'k', 'p', 'g'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeFileBase = (s, fallback) => (String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim() || fallback);

  const glyphName = (n, o, hot = false) =>
    (n === 's' ? 'spasi' : NAMES[n] + (OCT_SUFFIX[o] ?? '')) + (hot ? 'p' : '');

  // validasi bentuk satu notasi (dari draf/undo yang mungkin rusak)
  const isNote = (x) => x && NOTE_KEYS.includes(x.n) &&
    Number.isInteger(x.o) && x.o >= OCT_MIN && x.o <= OCT_MAX &&
    Number.isInteger(x.d) && x.d >= 0 && x.d <= 7 &&
    Number.isInteger(x.g) && x.g >= 0 && x.g <= 4 &&
    (x.k === undefined || (Number.isInteger(x.k) && x.k >= 0 && x.k <= 3)) &&
    (x.m === undefined || (Number.isInteger(x.m) && x.m >= 0 && x.m <= 7)) &&
    (x.r === undefined || (Number.isInteger(x.r) && x.r >= 0 && x.r <= 3));

  // ---------- state ----------
  const S = {
    notes: [],            // {n, o, d, g, m, r}  m = tanda kolotomik (bit 1 kempli, 2 kempur, 4 gong),
                          // r = tanda ulang (bit 1: "||:" sebelum notasi, bit 2: ":||" sesudahnya)
    title: '',
    laras: 'Pelog',
    inst: 'gangsa',
    oct: 3,
    dur: 3,
    gOn: false,
    gCount: 1,
    sel: -1,
    bpm: BPM_STD,
    btnSound: true,
    colSound: true,      // bunyikan kempli/kempur/gong saat diputar
    colVol: 0.8,         // volume tanda kolotomik 0..1
    trueOct: true,       // nada di luar rentang bilah dibunyikan di oktaf aslinya
    zoom: 1,             // perbesaran tampilan kertas (tidak memengaruhi cetak)
    fileName: null,
    fileHandle: null,
    dirty: false,
  };
  let ready = false;          // glyph sudah dimuat
  const undoStack = [], redoStack = [];

  // entri undo menyimpan juga nama/handle berkas, agar undo setelah "Buka"/"Baru"
  // tidak membuat Ctrl+S menimpa berkas yang salah
  const snapshot = () => ({
    data: JSON.stringify({ notes: S.notes, title: S.title, laras: S.laras }),
    fileName: S.fileName,
    fileHandle: S.fileHandle,
  });
  function restore(snap) {
    const o = JSON.parse(snap.data);
    S.notes = o.notes; S.title = o.title; S.laras = o.laras;
    S.fileName = snap.fileName; S.fileHandle = snap.fileHandle;
    if (S.sel >= S.notes.length) S.sel = -1;
    syncFromSelection();
  }
  function pushUndo(snap = snapshot()) {
    undoStack.push(snap);
    if (undoStack.length > 300) undoStack.shift();
    redoStack.length = 0;
  }
  // naik setiap kali isi notasi berubah; dipakai saveFile untuk tahu apakah ada edit
  // yang masuk selama proses tulis (agar tanda "belum disimpan" tidak hilang keliru)
  let editVersion = 0;
  function changed() {
    editVersion++;
    if (player) stopPlay();          // indeks notasi bisa bergeser: jangan biarkan pemutaran jalan
    S.dirty = true;
    persist();
    render();
  }

  // ---------- aturan ketukan ----------
  // Sama seperti aslinya: notasi yang mulai di tengah ketukan harus tepat menutup ketukan
  // (atau berhenti sebelum batasnya).
  function fits(pos, d) {
    const p = pos % 4;
    return p === 0 || (p + d) % 4 === 0 || p + d < 4;
  }
  function firstInvalid(notes) {
    let pos = 0;
    for (let k = 0; k < notes.length; k++) {
      if (!isNote(notes[k])) return k;
      const d = Q[notes[k].d];
      if (!fits(pos, d)) return k;
      pos += d;
    }
    return -1;
  }
  const totalQ = (notes = S.notes) => notes.reduce((a, n) => a + Q[n.d], 0);
  // gantungan N valid bila ada N notasi sebelumnya dan semuanya tanpa gantungan
  function gantunganOK(notes, k, g) {
    if (g <= 0) return true;
    if (k < g) return false;
    for (let j = k - g; j < k; j++) if (notes[j].g > 0) return false;
    return true;
  }
  function normalizeGantungan(notes) {
    let fixed = 0;
    notes.forEach((n, k) => { if (n.g > 0 && !gantunganOK(notes, k, n.g)) { n.g = 0; fixed++; } });
    return fixed;
  }

  // ---------- layout ----------
  function place(pos) {
    const line = Math.floor(pos / LINE_Q);
    const inLine = pos % LINE_Q;
    return { line, x: X0 + Math.floor(inLine / 4) * BEAT_W + (inLine % 4) * QW, y: TOP + line * LINE_H };
  }
  function layout(notes) {
    const items = [];
    let pos = 0;
    notes.forEach((n, k) => {
      const d = Q[n.d];
      // titik perpanjangan di setiap awal ketukan yang dilewati notasi
      const dots = [];
      for (let b = Math.floor(pos / 4) * 4 + 4; b < pos + d; b += 4) dots.push(place(b));
      items.push({ k, n, pos, d, at: place(pos), dots });
      pos += d;
    });
    // grup ketukan: mulai di notasi yang jatuh tepat di awal ketukan
    const groups = [];
    for (const it of items) {
      if (it.pos % 4 === 0 || !groups.length) groups.push([it]);
      else groups[groups.length - 1].push(it);
    }
    return { items, groups, total: pos };
  }

  // potongan horizontal per baris untuk rentang dari item a sampai item b
  function segments(a, b) {
    const out = [];
    for (let l = a.at.line; l <= b.at.line; l++) {
      const y = TOP + l * LINE_H;
      const x1 = l === a.at.line ? a.at.x : X0 - 8;
      const x2 = l === b.at.line ? b.at.x + GW : X0 + 7 * BEAT_W + 3 * QW + GW + 8;
      out.push({ y, x1, x2, openL: l !== a.at.line, openR: l !== b.at.line });
    }
    return out;
  }

  // ---------- glyph ----------
  const GLYPHS = {};
  const ALL_GLYPHS = [];
  for (const n of ['a', 'i', 'o', 'e', 'u', 'w', 'y']) for (const o of [OCT_MIN, 3, OCT_MAX]) {
    ALL_GLYPHS.push(glyphName(n, o), glyphName(n, o, true));
  }
  ALL_GLYPHS.push('spasi', 'spasip');

  async function loadGlyphs() {
    await Promise.all(ALL_GLYPHS.map(async (g) => {
      const r = await fetch(`assets/glyph/${g}.png`);
      if (!r.ok) throw new Error(`${g}.png (${r.status})`);
      const blob = await r.blob();
      GLYPHS[g] = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = () => rej(fr.error);
        fr.readAsDataURL(blob);
      });
    }));
    const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    holder.setAttribute('width', 0); holder.setAttribute('height', 0);
    holder.setAttribute('aria-hidden', 'true');
    holder.id = 'glyphDefs';
    holder.style.position = 'absolute';
    holder.innerHTML = `<defs>${ALL_GLYPHS.map((g) => symbolDef(g)).join('')}</defs>`;
    document.body.prepend(holder);
  }
  // prefix id berbeda untuk SVG ekspor/cetak supaya tidak bentrok dengan defs halaman
  const symbolDef = (g, prefix = 'g') =>
    `<symbol id="${prefix}-${g}" viewBox="0 0 ${GW} ${GH}"><image width="${GW}" height="${GH}" href="${GLYPHS[g]}" xlink:href="${GLYPHS[g]}"/></symbol>`;

  // ---------- zoom kertas ----------
  // Hanya ukuran tampil SVG yang berubah (CSS, lihat .sheet di style.css); isi dan hasil
  // cetak tidak terpengaruh. Glyph beresolusi 4x sehingga tetap tajam sampai 200%.
  const ZOOM_MIN = 0.5, ZOOM_MAX = 2;
  const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));
  function applyZoom() {
    $('#sheet').style.setProperty('--zoom', S.zoom);
    $('#zoomVal').textContent = `${Math.round(S.zoom * 100)}%`;
    $('[data-act=zoomOut]').disabled = S.zoom <= ZOOM_MIN;
    $('[data-act=zoomIn]').disabled = S.zoom >= ZOOM_MAX;
  }
  // anchor: titik di dalam area kertas (koordinat klien) yang dipertahankan di tempatnya
  function setZoom(z, anchor) {
    z = clampZoom(z);
    if (z === S.zoom) return;
    const wrap = $('#sheetWrap'), r = wrap.getBoundingClientRect();
    const ax = anchor ? anchor.x - r.left : wrap.clientWidth / 2;
    const ay = anchor ? anchor.y - r.top : wrap.clientHeight / 2;
    const fx = (wrap.scrollLeft + ax) / S.zoom, fy = (wrap.scrollTop + ay) / S.zoom;
    S.zoom = z;
    applyZoom();
    wrap.scrollLeft = fx * z - ax;
    wrap.scrollTop = fy * z - ay;
    persist();
  }
  function stepZoom(dir, anchor) {
    const next = dir > 0 ? ZOOM_STEPS.find((s) => s > S.zoom + 0.001) : [...ZOOM_STEPS].reverse().find((s) => s < S.zoom - 0.001);
    setZoom(next ?? (dir > 0 ? ZOOM_MAX : ZOOM_MIN), anchor);
  }
  function fitZoom() {
    const wrap = $('#sheetWrap'), cs = getComputedStyle(wrap);
    const avail = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
    setZoom(Math.floor((avail / SHEET_W) * 100) / 100);
  }

  // ---------- render ----------
  function buildSVG({ clean = false, parts = false } = {}) {
    const L = layout(S.notes);
    const lines = Math.max(1, Math.floor(L.total / LINE_Q) + (clean && L.total % LINE_Q === 0 && L.total ? 0 : 1));
    const H = Math.max(clean ? 0 : 600, TOP + lines * LINE_H + 10);
    const P = clean ? 'x' : 'g';      // prefix id symbol
    const used = new Set();
    const p = [];
    const ink = '#1b1b1b';
    const use = (cls, g, x, y) => {
      used.add(g);
      return `<use class="${cls}" href="#${P}-${g}" xlink:href="#${P}-${g}" x="${x}" y="${y}" width="${GW}" height="${GH}"/>`;
    };

    p.push(`<rect class="paper" width="${SHEET_W}" height="${H}" fill="${clean ? '#ffffff' : '#fbf7ec'}"/>`);
    // kepala
    if (S.title) {
      p.push(`<text x="${SHEET_W / 2}" y="52" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="26" font-weight="700" fill="${ink}">${esc(S.title)}</text>`);
    }
    p.push(`<text x="${X0 + 6}" y="${TOP - 46}" font-family="Calibri, 'Segoe UI', sans-serif" font-size="14" font-weight="700" fill="${ink}">Laras ${esc(S.laras)}</text>`);

    // tanda ulang ||: dan :|| (Rai, "Tabuh Telu Pegongan"; Rembang 1985: "pengulangan lagu")
    const repAt = new Set();
    const LINE_END = X0 + 8 * BEAT_W;
    for (const it of L.items) {
      const r = it.n.r || 0;
      if (r & 1) {
        p.push(repeatSVG(it.at.x - 11.5, it.at.y, true, ink));
        repAt.add(`${it.at.line}:${it.at.x}`);
      }
      if (r & 2) {
        let q = place(it.pos + it.d);
        if (q.x === X0) q = { line: q.line - 1, x: LINE_END, y: q.y - LINE_H };   // tepat di akhir baris
        p.push(repeatSVG(q.x - 10, q.y, false, ink));
        repAt.add(`${q.line}:${q.x}`);
      }
    }

    // garis tengah baris (pemisah 4 ketukan)
    const reach = new Map();
    for (const it of L.items) for (const q of [it.at, ...it.dots]) reach.set(q.line, Math.max(reach.get(q.line) ?? 0, q.x));
    for (const [line, maxX] of reach) {
      if (maxX >= X0 + 4 * BEAT_W && !repAt.has(`${line}:${X0 + 4 * BEAT_W}`)) {
        const y = TOP + line * LINE_H;
        p.push(`<rect x="${X0 + 4 * BEAT_W - 5}" y="${y}" width="1.2" height="35" fill="${ink}"/>`);
      }
    }

    // garis atas
    for (const g of L.groups) {
      const short = g.length >= 2 || g[0].d < 4;
      if (!short) continue;
      for (const s of segments(g[0], g[g.length - 1])) {
        p.push(`<rect x="${s.x1}" y="${s.y - 7}" width="${s.x2 - s.x1}" height="2" fill="${ink}"/>`);
      }
      // garis kedua untuk rangkaian 1/4 ketukan
      let run = [];
      const flush = () => {
        if (run.length) for (const s of segments(run[0], run[run.length - 1])) {
          p.push(`<rect x="${s.x1}" y="${s.y - 12}" width="${s.x2 - s.x1}" height="2" fill="${ink}"/>`);
        }
        run = [];
      };
      for (const it of g) { if (it.d === 1) run.push(it); else flush(); }
      flush();
    }

    // gantungan bawah: garis lengkung (ligatura/legato) di bawah nada-nada yang disambung.
    // Aplikasi asli memakai kurung siku; tidak ada sumber notasi Bali yang memakai bentuk itu,
    // sedangkan garis lengkung di bawah lambang nada untuk "menggabungkan nada yang berbeda"
    // adalah konvensi notasi karawitan/vokal Indonesia (lihat README).
    for (const it of L.items) {
      const g = it.n.g;
      if (!g || !gantunganOK(S.notes, it.k, g)) continue;
      const a = L.items[it.k - g];
      for (const s of segments(a, it)) {
        const y0 = s.y + GH + 5, sag = 9;
        const x1 = s.x1 + (s.openL ? 0 : 4), x2 = s.x2 - (s.openR ? 0 : 4);
        const ease = Math.min(18, (x2 - x1) / 2);
        let d;
        if (!s.openL && !s.openR) d = `M${x1} ${y0}C${x1 + ease} ${y0 + sag * 1.3} ${x2 - ease} ${y0 + sag * 1.3} ${x2} ${y0}`;
        else if (s.openL && s.openR) d = `M${x1} ${y0 + sag}H${x2}`;
        else if (s.openL) d = `M${x1} ${y0 + sag}H${x2 - ease}Q${x2} ${y0 + sag} ${x2} ${y0}`;
        else d = `M${x1} ${y0}Q${x1} ${y0 + sag} ${x1 + ease} ${y0 + sag}H${x2}`;
        p.push(`<path class="gantungan" d="${d}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
      }
    }

    // notasi
    for (const it of L.items) {
      const hot = !clean && player && player.cur === it.k;
      const oor = !clean && !inRange(S.inst, S.laras, it.n.n, it.n.o);
      p.push(`<g class="note-hit${oor ? ' oor' : ''}" data-i="${it.k}">`);
      if (!clean) {
        p.push(`<rect class="hl${it.k === S.sel ? ' sel' : ''}" x="${it.at.x - 4}" y="${it.at.y - 15}" width="${GW + 8}" height="${GH + 30}" rx="4"/>`);
      }
      p.push(use('glyph', glyphName(it.n.n, it.n.o, hot), it.at.x, it.at.y));
      p.push(markSVG(markBits(it.n), it.at.x, it.at.y, hot ? '#b8860b' : ink));
      for (const q of it.dots) p.push(use('dot', hot ? 'spasip' : 'spasi', q.x, q.y));
      p.push('</g>');
    }

    // kursor sisip
    if (!clean && S.sel < 0) {
      const c = place(L.total);
      p.push(`<rect class="caret" x="${c.x + 2}" y="${c.y + 2}" width="${GW - 4}" height="${GH - 4}" rx="3" fill="none" stroke="#d4a13a" stroke-width="2" stroke-dasharray="4 3"/>`);
    }

    const defs = clean ? `<defs>${[...used].map((g) => symbolDef(g, 'x')).join('')}</defs>` : '';
    if (parts) return { defs, body: p.join(''), H, lines };
    const label = esc(S.title ? `Notasi ${S.title}` : 'Lembar notasi');
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" role="img" aria-label="${label}" width="${SHEET_W}" height="${H}" viewBox="0 0 ${SHEET_W} ${H}">${defs}${p.join('')}</svg>`;
  }

  // tanda ulang selebar 9 px mulai x: "||:" (start) atau ":||" (akhir)
  function repeatSVG(x, y, start, color) {
    const thin = start ? x + 4.5 : x + 4.5, thick = start ? x : x + 6.5;
    const dotX = start ? x + 8.2 : x + 1;
    return `<g class="repeat" fill="${color}"><rect x="${thick}" y="${y}" width="2.5" height="35"/>` +
      `<rect x="${thin}" y="${y}" width="1"  height="35"/>` +
      `<circle cx="${dotX}" cy="${y + 12}" r="1.6"/><circle cx="${dotX}" cy="${y + 23}" r="1.6"/></g>`;
  }

  // tanda kolotomik di atas/sekitar glyph (di atas garis nilai yang ada di y-7 dan y-12)
  // m = bitmask tanda. Kempli (garis) dan kempur (+) di atas nada; bila keduanya ada, kempli
  // diletakkan di atas tanda +. Gong berupa kurung di kiri-kanan nada.
  function markSVG(m, x, y, color) {
    if (!m) return '';
    const cx = x + GW / 2;
    const p = [];
    if (m & 2) p.push(`<rect x="${cx - 6}" y="${y - 24}" width="12" height="2.6"/><rect x="${cx - 1.3}" y="${y - 29}" width="2.6" height="12.6"/>`);
    if (m & 1) p.push(`<rect x="${cx - 7}" y="${m & 2 ? y - 34 : y - 24}" width="14" height="3"/>`);
    if (m & 4) {
      const f = `font-family="Georgia, 'Times New Roman', serif" font-size="34"`;
      p.push(`<text x="${x - 2}" y="${y + 30}" text-anchor="end" ${f}>(</text><text x="${x + GW + 2}" y="${y + 30}" ${f}>)</text>`);
    }
    return `<g class="mark" fill="${color}">${p.join('')}</g>`;
  }

  function render() {
    if (ready) $('#sheet').innerHTML = buildSVG();
    renderUI();
  }

  function renderUI() {
    $$('#pad button').forEach((b) => {
      const src = `assets/glyph/${glyphName(b.dataset.n, S.oct)}.png`;
      const img = $('img', b);
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      const key = noteKey(S.laras, b.dataset.n, S.oct);
      const hasKey = !!key;
      $('kbd', b).textContent = key;
      const extra = b.dataset.n === 'w' ? ' — nada pemero, suku ilut' : b.dataset.n === 'y' ? ' — nada pemero, pepet' : '';
      b.title = `${b.dataset.n === 's' ? 'spasi / jeda' : NAMES[b.dataset.n]}${extra}${hasKey ? ` (tombol ${key})` : ''}`;
    });
    const selNote = S.notes[S.sel];
    $$('#octave button').forEach((b) => b.classList.toggle('on', +b.dataset.o === S.oct));
    $$('#duration button').forEach((b) => b.classList.toggle('on', +b.dataset.d === S.dur));
    $$('#gCount button').forEach((b) => { b.classList.toggle('on', +b.dataset.g === S.gCount); b.disabled = !S.gOn || !!selNote; });
    $('#gOn').checked = S.gOn && !selNote;
    $('#gOn').disabled = !!selNote;
    const markTarget = S.notes[S.sel >= 0 ? S.sel : S.notes.length - 1];
    $$('#marks button').forEach((b) => {
      b.classList.toggle('on', !!markTarget && !!(markBits(markTarget) & MARK_BIT[+b.dataset.k]));
      b.setAttribute('aria-pressed', String(b.classList.contains('on')));
      b.disabled = !markTarget;
    });
    $('#markHint').textContent = S.sel >= 0 ? `notasi #${S.sel + 1}` : (S.notes.length ? 'notasi terakhir' : '');
    $$('#repeats button').forEach((b) => {
      b.classList.toggle('on', !!markTarget && !!((markTarget.r || 0) & +b.dataset.r));
      b.disabled = !markTarget;
    });
    $$('#pad .pemero').forEach((b) => { b.hidden = S.laras !== 'Gambangan'; });
    $('#pad').classList.toggle('pad7', S.laras === 'Gambangan');   // 4×2 untuk 8 tombol, 3×2 untuk 6
    $$('#laras button').forEach((b) => b.classList.toggle('on', b.dataset.l === S.laras));
    const [lo, hi] = keyRange(S.inst, S.laras);
    const oorCount = S.notes.filter((n) => !inRange(S.inst, S.laras, n.n, n.o)).length;
    const G = GEMBYANG[S.laras], L = G.length;
    const keyName = (i) => `${NAMES[G[i % L]]} ${OCT_NAME[OCT_MIN + Math.floor(i / L)]}`;
    $('#inst').title = `Bilah ${INST_NAME[S.inst]}: ${hi - lo + 1} nada, ${keyName(lo)} – ${keyName(hi)}` +
      (oorCount ? `. ${oorCount} notasi di luar rentang (pudar).` : '');
    $$('#inst button').forEach((b) => b.classList.toggle('on', b.dataset.i === S.inst));
    $('#btnSound').checked = S.btnSound;
    $('#trueOct').checked = S.trueOct;
    $('#colSound').checked = S.colSound;
    $('#colVol').value = Math.round(S.colVol * 100);
    $('#colVol').disabled = !S.colSound;
    $('#colVolVal').textContent = `${Math.round(S.colVol * 100)}%`;
    if (document.activeElement !== $('#title')) $('#title').value = S.title;

    $('#editBox').hidden = !selNote;
    $('#delBox').hidden = !!selNote;
    $('#delBox button').disabled = !S.notes.length;
    if (selNote) {
      $('#selInfo').textContent = selNote.n === 's'
        ? `#${S.sel + 1} · spasi · ${DUR_LABEL[selNote.d]}`
        : `#${S.sel + 1} · ${NAMES[selNote.n]} · ${OCT_NAME[selNote.o]} · ${DUR_LABEL[selNote.d]}${markBits(selNote) ? ` · ${markList(markBits(selNote)).map((i) => MARKS[i]).join(' + ')}` : ''}` +
          (inRange(S.inst, S.laras, selNote.n, selNote.o) ? '' : ' · di luar bilah');
    }
    $('#modeHint').textContent = selNote ? 'mode ganti notasi' : '';

    const bpm = S.bpm;
    $('#tempoVal').innerHTML = `${bpm}<small>BPM</small>`;
    $('[data-act=tempoUp]').disabled = bpm >= BPM_MAX;
    $('[data-act=tempoDown]').disabled = bpm <= BPM_MIN;

    $('#stCount').textContent = `Notasi : ${S.notes.length}`;
    $('#stDur').textContent = `Durasi : ${DUR_LABEL[S.dur] ?? '–'}`;
    $('#stTempo').textContent = `Tempo : ${bpm} BPM`;
    const fn = $('#fileName');
    fn.textContent = S.fileName || `${safeFileBase(S.title, 'Tanpa judul')}.gnd`;
    fn.classList.toggle('dirty', S.dirty);
    $('[data-act=undo]').disabled = !undoStack.length;
    $('[data-act=redo]').disabled = !redoStack.length;
    const playing = !!(player || starting);
    $('#playBtn').classList.toggle('playing', playing);
    $('#playBtn').textContent = playing ? '❚❚' : '▶';
    $('#playBtn').title = playing ? 'Jeda' : 'Putar';
  }

  function status(t) { $('#stMsg').textContent = t; }
  let notifTimer;
  function notif(msg, kind = 'err') {
    const n = $('#notif');
    n.textContent = msg;
    n.className = `notif show${kind === 'info' ? ' info' : ''}`;
    clearTimeout(notifTimer);
    notifTimer = setTimeout(() => n.classList.remove('show'), 3500);
  }

  function scrollToCaret() {
    const el = $('#sheet .caret') || $(`#sheet .note-hit[data-i="${S.sel}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---------- rentang instrumen ----------
  // Susunan bilah menurut Suharta & Yulianti 2011 (ISI Denpasar), hlm. 38-41:
  //  - pemade/gangsa: 10 bilah, ndong sampai nding (dong-deng-dung-dang-ding-dong-...-ding)
  //  - calung/jublag: 5 bilah nding-ndong-ndeng-ndung-ndang dalam oktaf sedang
  // Di sini gembyang dimulai dari ding (ding nada terendah, Vitale & Sethares 2021), sehingga
  // bilah gangsa = dong..dang rendah, seluruh oktaf sedang, dan ding tinggi.
  // Untuk Gambangan (7 nada) pola yang sama memberi 14 bilah, sama dengan gambang (14 bilah).
  const GEMBYANG = { Pelog: ['i', 'o', 'e', 'u', 'a'], Slendro: ['i', 'o', 'e', 'u', 'a'],
    Gambangan: ['i', 'o', 'e', 'w', 'u', 'a', 'y'] };
  const INST_NAME = { gangsa: 'gangsa (pemade)', jublag: 'jublag (calung)' };
  function keyRange(inst, laras) {
    const L = GEMBYANG[laras].length;
    return inst === 'jublag' ? [L, 2 * L - 1] : [1, 2 * L];
  }
  const keyIndex = (laras, n, o) => (o - OCT_MIN) * GEMBYANG[laras].length + GEMBYANG[laras].indexOf(n);
  function inRange(inst, laras, n, o) {
    if (n === 's') return true;
    const [lo, hi] = keyRange(inst, laras), i = keyIndex(laras, n, o);
    return i >= lo && i <= hi;
  }
  // oktaf bunyi (I..V pada tabel Peliatan): oktaf sedang gangsa = III (oktaf tengah pemade);
  // jublag satu oktaf di bawah pemade, jadi oktaf sedangnya = II. Nada di luar rentang bilah
  // dibunyikan di oktaf aslinya (trueOct, bawaan) atau dipindah ke oktaf terdekat yang ada di
  // instrumen, sesuai pilihan "Bunyikan oktaf asli" di panel.
  function soundOct(inst, laras, n, o, trueOct = S.trueOct) {
    const shift = inst === 'jublag' ? 1 : 0;
    if (trueOct) return { abs: o - shift, moved: false };
    const [lo, hi] = keyRange(inst, laras);
    let oc = o;
    while (keyIndex(laras, n, oc) < lo) oc++;
    while (keyIndex(laras, n, oc) > hi) oc--;
    return { abs: oc - shift, moved: oc !== o };
  }

  // ---------- audio ----------
  // Penalaan mengikuti pengukuran akademik, bukan 12-TET:
  //  - Pelog (selisir): gamelan gong kebyar Peliatan (Gunung Sari), rata-rata pengumbang (-) dan
  //    pengisep (+) per oktaf. Vitale & Sethares 2021, "Balinese Gamelan Tuning", AAWM 9(2), Fig. 7.
  //    Ding adalah nada terendah gembyang; urutan naik i-o-e-u-a, lalu ding oktaf berikutnya.
  //    Oktaf notasi 1..5 = oktaf I..V tabel (oktaf III = oktaf tengah pemade). Oktaf V selain ding
  //    tidak diukur: diambil 2x oktaf IV dengan ombak yang sama (~8 Hz).
  //  - Slendro: rata-rata interval gender wayang saih begbeg (Kartawan 2014, UBC, Tabel 3.2):
  //    I-O 223, O-E 251,3, E-U 230,6, U-A 238, A-I 270 cent, dinormalkan ke oktaf 1200 cent;
  //    ombak pengumbang lambat ~6 Hz. Ding oktaf tengah dipatok 440 Hz (tinggi nada sampel).
  // Sampel 12-TET bawaan aplikasi asli digeser ke frekuensi target lewat playbackRate.
  const PELOG_HZ = {   // [pengumbang, pengisep] untuk oktaf I..IV (+ V untuk ding)
    i: [[136.5, 144.0], [281.9, 289.2], [566.9, 575.0], [1141.9, 1151.6], [2352.0, 2361.6]],
    o: [[152.4, 160.1], [308.5, 316.4], [600.5, 609.4], [1241.4, 1247.1]],
    e: [[169.0, 176.4], [331.3, 339.2], [665.8, 673.2], [1374.3, 1384.1]],
    u: [[204.2, 212.4], [407.9, 416.6], [845.1, 852.9], [1713.8, 1720.3]],
    a: [[220.2, 228.7], [443.3, 451.2], [912.4, 920.4], [1846.4, 1853.9]],
  };
  const SLENDRO_STEPS = [223, 251.3, 230.6, 238, 270];      // I-O, O-E, E-U, U-A, A-I'
  const SLENDRO_CENTS = (() => {
    const tot = SLENDRO_STEPS.reduce((x, y) => x + y, 0);
    const out = { i: 0 }; let c = 0;
    ['o', 'e', 'u', 'a'].forEach((n, j) => { c += SLENDRO_STEPS[j] * 1200 / tot; out[n] = c; });
    return out;
  })();
  const SLENDRO_DING3 = 440, SLENDRO_OMBAK = 6, PELOG_OMBAK = 8;
  //  - Gambangan (pelog saih pitu gambang): cent dari ding menurut DaMuSc / Rechberger 2018
  //    ("Pelog Saih Pitu Gambang"): 0, 186, 320, 502, 707, 816, 996. Nilai dong/dung/dang hampir
  //    sama dengan selisir Peliatan, sehingga ding dipatok ke ding pengumbang Pelog per oktaf.
  //    Ombak disamakan dengan Pelog (~8 Hz) karena sumber tidak memberi angka ombak gambang.
  const GAMBANG_CENTS = { i: 0, o: 186, e: 320, w: 502, u: 707, a: 816, y: 996 };
  function targetHz(laras, n, o) {
    if (laras === 'Pelog') {
      const t = PELOG_HZ[n];
      if (t[o - 1]) return t[o - 1];
      const um = t[3][0] * 2;                               // oktaf V di luar tabel
      return [um, um + PELOG_OMBAK];
    }
    if (laras === 'Gambangan') {
      const um = targetHz('Pelog', 'i', o)[0] * 2 ** (GAMBANG_CENTS[n] / 1200);
      return [um, um + PELOG_OMBAK];
    }
    const um = SLENDRO_DING3 * 2 ** (o - 3) * 2 ** (SLENDRO_CENTS[n] / 1200);
    return [um, um + SLENDRO_OMBAK];
  }
  // nada dasar terukur sampel asli (Hz), per laras: nada -> oktaf file 1..5.
  // PELOG/U/U5.wav cacat (nadanya meleset) sehingga tidak dipakai.
  const SAMPLE_HZ = {
    Pelog: { i: [138.6, 277.2, 554.9, 1104.2, 2212.6], o: [147.0, 294.2, 588.0, 1169.9, 2354.0],
      e: [164.8, 329.6, 659.5, 1314.6, 2631.1], u: [207.9, 415.1, 830.9, 1656.4, null],
      a: [110.1, 220.1, 440.0, 880.1, 1753.0] },
    Slendro: { i: [110.1, 220.0, 440.0, 880.4, 1759.0], o: [123.5, 247.0, 494.5, 983.8, 1971.4],
      e: [138.6, 277.4, 554.9, 1104.2, 2214.8], u: [164.8, 329.8, 659.5, 1314.6, 2633.9],
      a: [185.0, 369.8, 740.2, 1475.6, 2953.2] },
  };
  // Gambangan punya sampel sendiri (7 nada, termasuk deung dan daing), dibuat dari sampel Pelog
  // dengan re-tools/make_gambangan_samples.py dan ditala tepat ke nada pengumbang Gambangan.
  SAMPLE_HZ.Gambangan = Object.fromEntries(Object.keys(GAMBANG_CENTS).map((n) =>
    [n, [1, 2, 3, 4, 5].map((o) => targetHz('Gambangan', n, o)[0])]));
  const sampleLaras = (laras) => normLaras(laras);
  // pilih berkas sampel yang paling dekat ke frekuensi target (biasanya nada yang sama).
  function sampleFor(laras, n, o) {
    const hz = targetHz(laras, n, o);
    const table = SAMPLE_HZ[sampleLaras(laras)];
    const tones = table[n] ? [n] : Object.keys(table);
    let best = null;
    for (const t of tones) table[t].forEach((f, j) => {
      if (f && (!best || Math.abs(Math.log(hz[0] / f)) < Math.abs(Math.log(hz[0] / best.f)))) best = { t, o: j + 1, f };
    });
    return { n: best.t, o: best.o, rates: hz.map((h) => h / best.f), hz };
  }

  // Bunyi tanda kolotomik disintesis (tidak ada sampel rekaman): gabungan gelombang sinus
  // dengan parsial tak-harmonis, peluruhan eksponensial, dan bunyi pukulan pendek dari derau.
  // Nilainya perkiraan telinga, bukan hasil pengukuran:
  //  - kempli: gong kecil diletakkan mendatar, dipukul panggul kayu; bunyi pendek dan kering.
  //  - kempur: gong gantung sedang; bunyi rendah beberapa detik, dengan ombak.
  //  - gong  : gong gantung terbesar; bunyi sangat rendah dan panjang, ombak lambat, nada
  //            sedikit turun sesaat setelah dipukul.
  // parts: [rasio frekuensi, amplitudo]; beat: selisih Hz pasangan nada dasar (ombak);
  // decay: detik sampai ±-40 dB; bend: nada awal lebih tinggi sekian (proporsi); hit: kuat derau pukulan.
  const COLO = {
    1: { f: 620, parts: [[1, 1], [2.31, 0.4], [3.87, 0.18]], beat: 0, decay: 0.22, attack: 0.002, bend: 0, gain: 0.32, hit: 0.5, hitHz: 2600 },
    2: { f: 146, parts: [[1, 1], [2.03, 0.32], [2.74, 0.2], [4.08, 0.07]], beat: 2.4, decay: 2.6, attack: 0.008, bend: 0.01, gain: 0.55, hit: 0.12, hitHz: 900 },
    3: { f: 66, parts: [[1, 1], [1.99, 0.42], [2.71, 0.22], [4.15, 0.06]], beat: 1.6, decay: 6.5, attack: 0.02, bend: 0.018, gain: 0.85, hit: 0.07, hitHz: 400 },
  };

  const audio = {
    ctx: null,
    buffers: new Map(),
    loading: new Map(),
    failed: new Set(),
    voices: [],
    active: new Set(),
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    key: (inst, laras, n, o) => `${inst}/${sampleLaras(laras).toLowerCase()}/${n}${o}`,
    decode(ab) {
      // Safari lama hanya mendukung bentuk callback
      return new Promise((res, rej) => {
        const p = this.ctx.decodeAudioData(ab, res, rej);
        if (p && p.then) p.then(res, rej);
      });
    },
    load(inst, laras) {
      if (!this.init()) return Promise.resolve(false);
      const jobs = [];
      const tones = Object.keys(SAMPLE_HZ[sampleLaras(laras)]);
      for (const n of tones) for (let o = 1; o <= 5; o++) {
        const k = this.key(inst, laras, n, o);
        if (this.buffers.has(k)) continue;
        if (!this.loading.has(k)) {
          this.loading.set(k, fetch(`assets/audio/${k}.m4a`)
            .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
            .then((ab) => this.decode(ab))
            .then((buf) => { this.buffers.set(k, buf); this.failed.delete(k); })
            .catch(() => { this.failed.add(k); })
            .finally(() => { this.loading.delete(k); }));
        }
        jobs.push(this.loading.get(k));
      }
      return Promise.all(jobs).then(() => {
        for (const n of tones) for (let o = 1; o <= 5; o++) {
          if (!this.buffers.has(this.key(inst, laras, n, o))) return false;
        }
        return true;
      });
    },
    damp(when) {
      for (const v of this.voices) {
        v.gain.gain.cancelScheduledValues(when);
        v.gain.gain.setTargetAtTime(0, when, 0.04);
        for (const src of v.srcs) { try { src.stop(when + 0.4); } catch { /* sudah berhenti */ } }
      }
      this.voices = [];
    },
    // legato=true: nada sebelumnya tidak diredam (dalam gantungan nada-nada disambung)
    play(n, o, when, legato = false) {
      const ctx = this.init();
      if (!ctx) return;
      when = Math.max(when ?? 0, ctx.currentTime);
      if (!legato) this.damp(when);
      if (n === 's') return;
      const sm = sampleFor(S.laras, n, soundOct(S.inst, S.laras, n, clampOct(o || 3)).abs);
      const buf = this.buffers.get(this.key(S.inst, S.laras, sm.n, sm.o));
      if (!buf) return;
      // pengumbang + pengisep dibunyikan bersama: selisih frekuensinya menghasilkan ombak
      const gain = ctx.createGain();
      gain.gain.value = 0.55;
      gain.connect(this.out());
      const srcs = sm.rates.map((r) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = r;
        src.connect(gain);
        src.start(when);
        return src;
      });
      const v = { srcs, gain };
      this.active.add(v);
      srcs[0].onended = () => this.active.delete(v);
      this.voices.push(v);
    },
    noise: null,
    master: null,
    // semua suara lewat limiter: nada bertumpuk (ombak, legato, gong) tidak pecah/clipping
    out() {
      if (!this.master) {
        const c = this.ctx.createDynamicsCompressor();
        c.threshold.value = -6;
        c.knee.value = 4;
        c.ratio.value = 12;
        c.attack.value = 0.003;
        c.release.value = 0.25;
        const g = this.ctx.createGain();      // ruang sisa: limiter masih bisa sedikit lewat batas
        g.gain.value = 0.8;
        c.connect(g);
        g.connect(this.ctx.destination);
        this.master = c;
      }
      return this.master;
    },
    // bunyi kempli (1), kempur (2), atau gong (3) pada waktu `when`; tidak ikut diredam nada berikutnya
    mark(m, when, vol = S.colVol) {
      const p = COLO[m];
      const ctx = this.init();
      if (!p || !ctx || !(vol > 0)) return;
      when = Math.max(when ?? 0, ctx.currentTime);
      const out = ctx.createGain();
      out.gain.value = p.gain * vol;
      out.connect(this.out());
      const srcs = [];
      const end = when + p.decay * 1.15;
      for (const [r, a] of p.parts) {
        const dec = p.decay / (1 + 0.9 * (r - 1));          // parsial tinggi lebih cepat hilang
        const pair = p.beat && r === 1 ? [0, p.beat] : [0];
        for (const b of pair) {
          const f = p.f * r + b;
          const o = ctx.createOscillator();
          o.type = 'sine';
          if (p.bend) {
            o.frequency.setValueAtTime(f * (1 + p.bend), when);
            o.frequency.exponentialRampToValueAtTime(f, when + 0.35);
          } else o.frequency.value = f;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0, when);
          g.gain.linearRampToValueAtTime(a / pair.length, when + p.attack);
          g.gain.setTargetAtTime(0, when + p.attack, dec / 4.6);
          o.connect(g);
          g.connect(out);
          o.start(when);
          o.stop(Math.min(end, when + dec * 1.15 + 0.05));
          srcs.push(o);
        }
      }
      if (p.hit) {
        if (!this.noise) {
          const len = Math.floor(ctx.sampleRate * 0.08);
          this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
          const d = this.noise.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        const n = ctx.createBufferSource();
        n.buffer = this.noise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = p.hitHz;
        bp.Q.value = 1.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(p.hit, when);
        g.gain.setTargetAtTime(0, when, 0.012);
        n.connect(bp); bp.connect(g); g.connect(out);
        n.start(when);
        srcs.push(n);
      }
      const v = { srcs, gain: out };
      this.active.add(v);
      srcs[0].onended = () => this.active.delete(v);
    },
    stopAll() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      for (const v of this.active) {
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setTargetAtTime(0, t, 0.03);
        for (const src of v.srcs) { try { src.stop(t + 0.2); } catch { /* */ } }
      }
      this.active.clear();
      this.voices = [];
    },
  };

  let soundWarned = false;
  function warnSound() {
    if (soundWarned) return;
    soundWarned = true;
    notif('Sebagian suara gagal dimuat. Pastikan halaman dibuka lewat server dan peramban mendukung AAC (.m4a).');
  }

  function buttonSound(n, o) {
    if (!S.btnSound || n === 's') return;
    const inst = S.inst, laras = S.laras;
    audio.load(inst, laras).then((ok) => {
      if (!ok) warnSound();
      // jangan bunyikan bila pengaturan berganti atau pemutaran sudah dimulai selama memuat
      if (!player && !starting && inst === S.inst && laras === S.laras) audio.play(n, o);
    });
  }

  // ---------- pemutaran ----------
  let player = null;
  let starting = 0;            // token: mencegah dua pemutaran bersamaan saat masih memuat
  async function startPlay() {
    if (player || starting) return stopPlay();
    if (!S.notes.length) { notif('Belum ada notasi untuk diputar.'); return; }
    const token = ++startToken;
    starting = token;
    renderUI();
    status('Memuat suara…');
    const ok = await audio.load(S.inst, S.laras);
    if (starting !== token) return;            // dibatalkan selama memuat
    starting = 0;
    if (!ok) warnSound();
    const ctx = audio.init();
    if (!ctx) { notif('Peramban ini tidak mendukung Web Audio.'); renderUI(); return; }
    const beat = 60 / S.bpm;
    const from = S.sel >= 0 ? S.sel : 0;
    let t = ctx.currentTime + 0.12;
    const sched = [];
    const tied = tiedNotes(S.notes);
    let prev = -1;
    for (const k of playOrder(S.notes, from)) {
      const n = S.notes[k];
      sched.push({ k, t });
      audio.play(n.n, n.o, t, tied.has(k) && prev === k - 1);
      if (S.colSound) for (const i of markList(markBits(n))) audio.mark(i, t);
      prev = k;
      t += (Q[n.d] / 4) * beat;
    }
    audio.damp(t);              // notasi terakhir diredam di akhir durasinya
    player = { sched, end: t, cur: -1, raf: 0 };
    status('Memutar');
    renderUI();
    const tick = () => {
      if (!player) return;
      const now = ctx.currentTime;
      let cur = -1;
      for (const s of player.sched) { if (s.t <= now) cur = s.k; else break; }
      if (cur !== player.cur) {
        highlight(player.cur, false);
        highlight(cur, true);
        player.cur = cur;
      }
      if (now >= player.end + 0.25) { stopPlay(true); return; }
      player.raf = requestAnimationFrame(tick);
    };
    player.raf = requestAnimationFrame(tick);
  }
  let startToken = 0;
  function stopPlay(natural = false) {
    if (starting) {                             // masih memuat: batalkan saja
      starting = 0;
      status('Berhenti');
      renderUI();
      return;
    }
    if (!player) return;
    cancelAnimationFrame(player.raf);
    const cur = player.cur;
    player = null;
    highlight(cur, false);
    if (!natural) audio.stopAll();
    status(natural ? 'Selesai diputar' : 'Berhenti');
    renderUI();
  }
  function highlight(k, on) {
    if (k < 0) return;
    const g = $(`#sheet .note-hit[data-i="${k}"]`);
    const n = S.notes[k];
    if (!g || !n) return;
    const name = glyphName(n.n, n.o, on);
    const use = $('use.glyph', g);
    use.setAttribute('href', `#g-${name}`);
    use.setAttribute('xlink:href', `#g-${name}`);
    $$('use.dot', g).forEach((d) => {
      d.setAttribute('href', `#g-${on ? 'spasip' : 'spasi'}`);
      d.setAttribute('xlink:href', `#g-${on ? 'spasip' : 'spasi'}`);
    });
    if (on) g.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---------- aksi edit ----------
  function inputNote(n) {
    if (PEMERO.includes(n) && S.laras !== 'Gambangan') {
      notif(`Nada ${NAMES[n]} hanya ada di laras Gambangan (pelog saih pitu).`);
      return;
    }
    if (player || starting) stopPlay();
    flash(n);
    if (S.sel >= 0) {
      const cur = S.notes[S.sel];
      const next = { ...cur, n, o: S.oct };
      if (next.n === cur.n && next.o === cur.o) { buttonSound(n, S.oct); return; }
      pushUndo();
      S.notes[S.sel] = next;
      buttonSound(n, S.oct);
      status('Ganti notasi');
      changed();
      return;
    }
    const d = Q[S.dur];
    const pos = totalQ();
    if (!fits(pos, d)) {
      const sisa = 4 - (pos % 4);
      notif(`Durasi ${DUR_LABEL[S.dur]} tidak pas. Sisa ketukan ini ${DUR_LABEL[Q.indexOf(sisa)]}.`);
      return;
    }
    let g = S.gOn ? S.gCount : 0;
    if (g && !gantunganOK(S.notes, S.notes.length, g)) {
      notif(`Gantungan ${g} tidak dapat dipasang: perlu ${g} notasi sebelumnya tanpa gantungan.`);
      g = 0;
    }
    pushUndo();
    S.notes.push({ n, o: S.oct, d: S.dur, g, m: 0, r: 0 });
    S.gOn = false;
    buttonSound(n, S.oct);
    status('Tulis notasi');
    changed();
    scrollToCaret();
  }

  // pasang/lepas tanda kolotomik pada notasi terpilih (atau notasi terakhir)
  function setMark(m) {
    if (player || starting) stopPlay();
    const k = S.sel >= 0 ? S.sel : S.notes.length - 1;
    if (k < 0) { notif('Belum ada notasi untuk diberi tanda kolotomik.'); return; }
    const cur = S.notes[k];
    const bit = MARK_BIT[m];
    const on = !(markBits(cur) & bit);          // tiap tanda dinyalakan/dimatikan sendiri
    pushUndo();
    S.notes[k] = { ...cleanNote(cur), m: markBits(cur) ^ bit };
    if (on && S.btnSound && S.colSound) audio.mark(m);
    status(on ? `Tanda ${MARKS[m]} dipasang pada notasi #${k + 1}` : `Tanda ${MARKS[m]} dilepas dari notasi #${k + 1}`);
    changed();
  }

  // pasang/lepas tanda ulang pada notasi terpilih (atau notasi terakhir); bit 1 = awal, 2 = akhir
  function setRepeat(bit) {
    if (player || starting) stopPlay();
    const k = S.sel >= 0 ? S.sel : S.notes.length - 1;
    if (k < 0) { notif('Belum ada notasi untuk diberi tanda ulang.'); return; }
    const cur = S.notes[k];
    const r = (cur.r || 0) ^ bit;
    pushUndo();
    S.notes[k] = { ...cur, r };
    const what = bit === 1 ? 'awal ulang ||:' : 'akhir ulang :||';
    status(r & bit ? `Tanda ${what} pada notasi #${k + 1}` : `Tanda ${what} notasi #${k + 1} dilepas`);
    changed();
  }

  // notasi yang disambung (legato) dengan notasi sebelumnya karena berada dalam satu gantungan
  function tiedNotes(notes) {
    const out = new Set();
    notes.forEach((n, k) => {
      if (n.g > 0 && gantunganOK(notes, k, n.g)) for (let j = k - n.g + 1; j <= k; j++) out.add(j);
    });
    return out;
  }

  // urutan pemutaran dengan tanda ulang: setiap :|| sekali kembali ke ||: terdekat sebelumnya
  // (atau ke awal lagu bila tidak ada)
  function playOrder(notes, from) {
    const out = [];
    const done = new Set();
    let k = from;
    while (k < notes.length && out.length < 50000) {
      out.push(k);
      if ((notes[k].r & 2) && !done.has(k)) {
        done.add(k);
        let j = k;
        while (j > 0 && !(notes[j].r & 1)) j--;
        k = j;
        continue;
      }
      k++;
    }
    return out;
  }

  function setOctave(o) {
    const oct = clampOct(o);
    S.oct = oct;
    const cur = S.notes[S.sel];
    if (cur && cur.n !== 's' && cur.o !== oct) {
      pushUndo();
      S.notes[S.sel] = { ...cur, o: oct };
      buttonSound(cur.n, oct);
      status('Ganti oktaf');
      changed();
    } else renderUI();
  }

  function setDuration(d) {
    const cur = S.notes[S.sel];
    if (cur) {
      if (cur.d === d) { S.dur = d; renderUI(); return; }
      const trial = S.notes.map((x) => ({ ...x }));
      trial[S.sel].d = d;
      const bad = firstInvalid(trial);
      if (bad >= 0) { notif(`Durasi ${DUR_LABEL[d]} membuat notasi #${bad + 1} tidak pas dengan ketukan.`); return; }
      pushUndo();
      S.notes = trial;
      S.dur = d;
      status('Ganti durasi');
      changed();
      return;
    }
    S.dur = d;
    renderUI();
  }

  function deleteNote() {
    if (player || starting) stopPlay();
    if (!S.notes.length) return;
    const k = S.sel >= 0 ? S.sel : S.notes.length - 1;
    const trial = S.notes.map((x) => ({ ...x }));
    trial.splice(k, 1);
    const bad = firstInvalid(trial);
    if (bad >= 0) { notif(`Notasi #${k + 1} tidak dapat dihapus: ketukan notasi sesudahnya jadi tidak pas.`); return; }
    pushUndo();
    const lost = normalizeGantungan(trial);
    S.notes = trial;
    if (S.sel >= 0) S.sel = Math.min(S.sel, S.notes.length - 1);
    syncFromSelection();
    status(lost ? 'Hapus notasi (gantungan yang tak valid dilepas)' : 'Hapus notasi');
    changed();
  }

  // samakan oktaf/durasi di panel dengan notasi terpilih
  function syncFromSelection() {
    const n = S.notes[S.sel];
    if (!n) return;
    if (n.n !== 's') S.oct = n.o;
    S.dur = n.d;
  }

  // toggle=true hanya untuk klik: klik notasi yang sama membatalkan pilihan
  function select(k, toggle = false) {
    if (player || starting) stopPlay();
    if (k < 0 || k >= S.notes.length || (toggle && k === S.sel)) {
      if (S.sel === -1) return;
      S.sel = -1;
      status('Mode tulis');
      render();
      return;
    }
    S.sel = k;
    syncFromSelection();
    status(`Notasi #${k + 1} terpilih`);
    render();
    $(`#sheet .note-hit[data-i="${k}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    restore(undoStack.pop());
    status('Batal');
    changed();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    restore(redoStack.pop());
    status('Ulangi');
    changed();
  }

  function flash(n) {
    const b = $(`#pad button[data-n="${n}"]`);
    if (!b) return;
    b.classList.add('hit');
    setTimeout(() => b.classList.remove('hit'), 120);
  }

  // ---------- berkas ----------
  function serialize() {
    const body = S.notes.map((n, i) => `${i}-${n.n}${n.o}${n.d}${n.g}`).join(' ');
    // bagian ke-4 (opsional) menyimpan tanda kolotomik, mis. "3k 7p 15g". Hanya ditulis bila
    // ada tanda, sehingga berkas tanpa tanda tetap bisa dibuka aplikasi Windows asli.
    const marks = S.notes.flatMap((n, i) => [
      (n.r & 1) ? `${i}[` : '', ...markList(markBits(n)).map((j) => `${i}${MARK_CODE[j]}`), (n.r & 2) ? `${i}]` : '',
    ]).filter(Boolean).join(' ');
    return `${body}${body ? ' ' : ''};${S.title.replace(/[;\r\n]/g, '')};${S.laras}${marks ? `;${marks}` : ''}`;
  }

  function parse(text) {
    const parts = text.replace(/^﻿/, '').replace(/\r?\n|\r/g, '').split(';');
    if (parts.length !== 3 && parts.length !== 4) throw new Error('Struktur berkas tidak dikenali.');
    const body = parts[0].trim();
    const notes = [];
    let octFixed = 0;
    if (body) {
      body.split(/\s+/).forEach((tok, i) => {
        const m = /^(\d+)-([aiueowys])([0-5])([0-7])(\d)$/.exec(tok);
        if (!m || +m[1] !== i) throw new Error(`Kode notasi ke-${i + 1} tidak valid: "${tok.slice(0, 20)}"`);
        const o = +m[3] || 3;
        if (o !== clampOct(o)) octFixed++;
        notes.push({ n: m[2], o: clampOct(o), d: +m[4], g: Math.min(4, +m[5]), m: 0, r: 0 });
      });
    }
    if (parts.length === 4 && parts[3].trim()) {
      for (const tok of parts[3].trim().split(/\s+/)) {
        const m = /^(\d+)([kpg[\]])$/.exec(tok);
        if (!m || +m[1] >= notes.length) throw new Error(`Tanda tidak valid: "${tok.slice(0, 20)}"`);
        const nt = notes[+m[1]];
        if (m[2] === '[') nt.r |= 1;
        else if (m[2] === ']') nt.r |= 2;
        else nt.m |= MARK_BIT[MARK_CODE.indexOf(m[2])];   // satu notasi boleh punya beberapa tanda
      }
    }
    const bad = firstInvalid(notes);
    if (bad >= 0) throw new Error(`Durasi notasi ke-${bad + 1} tidak sesuai ketukan.`);
    normalizeGantungan(notes);
    const laras = normLaras(parts[2]);
    if (laras !== 'Gambangan' && hasPemero(notes)) throw new Error('Nada deung/daing hanya boleh pada laras Gambangan.');
    return { doc: { notes, title: parts[1].trim().slice(0, 120), laras }, octFixed };
  }

  // Sebelum draf ditinggalkan (Baru, Buka, memuat berkas lain): konfirmasi dulu bila belum disimpan
  // ke berkas .gnd, lalu, setelah pengguna menekan OK, draf disalin ke daftar Berkas di localStorage.
  function confirmDiscard() {
    if (S.dirty && S.notes.length && !confirm('Notasi belum disimpan ke berkas .gnd. Lanjutkan? Notasi ini tetap disalin ke daftar Berkas.')) return false;
    archiveDraft();
    return true;
  }

  // ---------- berkas (salinan draf di localStorage) ----------
  function readBerkas() {
    try {
      const a = JSON.parse(localStorage.getItem(BERKAS_KEY) || '[]');
      return Array.isArray(a) ? a.filter((b) => b && typeof b.id === 'string' && Array.isArray(b.notes)) : [];
    } catch { return []; }
  }
  function writeBerkas(list) {
    localStorage.setItem(BERKAS_KEY, JSON.stringify(list));
  }
  const berkasSig = (b) => JSON.stringify([b.title || '', b.laras, b.notes]);
  // nama "Tanpa Judul ##": nomor berikutnya setelah nomor terbesar yang ada
  function untitledName(list) {
    let max = 0;
    for (const b of list) {
      const m = /^Tanpa Judul (\d+)$/.exec(b.name || '');
      if (m) max = Math.max(max, +m[1]);
    }
    return `Tanpa Judul ${String(max + 1).padStart(2, '0')}`;
  }
  // salin draf menjadi berkas baru; draf kosong, atau yang isinya sama persis dengan berkas
  // yang sudah ada (mis. baru dimuat dari daftar dan belum diubah), tidak disalin lagi. Hasil false = daftar penuh, draf tidak tersalin.
  function archiveDraft() {
    if (!S.notes.length && !S.title) return true;
    const list = readBerkas();
    const doc = {
      notes: S.notes.map(cleanNote),
      title: S.title, laras: S.laras, inst: S.inst, bpm: S.bpm,
    };
    if (list.some((b) => berkasSig(b) === berkasSig(doc))) return true;
    const now = Date.now();
    list.push({
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: S.title.trim() || untitledName(list),
      ...doc, created: now,
    });
    try { writeBerkas(list); return true; } catch {
      notif('Daftar Berkas penuh: notasi ini tidak dapat disalin. Hapus beberapa berkas lama.');
      return false;
    }
  }

  const fmtDate = (t) => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  function renderBerkas() {
    const list = readBerkas().sort((a, b) => b.created - a.created);
    const ul = $('#berkasList');
    ul.textContent = '';
    $('#berkasEmpty').hidden = list.length > 0;
    ul.hidden = !list.length;
    for (const b of list) {
      const li = document.createElement('li');
      const info = document.createElement('div');
      info.className = 'dl-name';
      const nm = document.createElement('b');
      nm.textContent = b.name;
      const sm = document.createElement('small');
      sm.textContent = `${b.notes.length} notasi · ${normLaras(b.laras)} · ${fmtDate(b.created)}`;
      info.append(nm, sm);
      const load = document.createElement('button');
      load.className = 'btn';
      load.textContent = 'Muat';
      load.dataset.berkasLoad = b.id;
      const del = document.createElement('button');
      del.className = 'btn danger';
      del.textContent = 'Hapus';
      del.dataset.berkasDel = b.id;
      li.append(info, load, del);
      ul.append(li);
    }
  }
  function openBerkas() {
    renderBerkas();
    const d = $('#berkasDlg');
    if (!d.open) d.showModal();
  }
  // ganti isi editor dengan dokumen {title, laras, inst, bpm} + notasi yang sudah divalidasi
  function applyDoc(b, notes) {
    if (player || starting) stopPlay();
    pushUndo();
    let laras = normLaras(b.laras);
    if (laras !== 'Gambangan' && hasPemero(notes)) laras = 'Gambangan';
    Object.assign(S, {
      notes: notes.map(cleanNote),
      title: typeof b.title === 'string' ? b.title.replace(/[;\r\n]/g, '').slice(0, 120) : '',
      laras, inst: b.inst === 'jublag' ? 'jublag' : 'gangsa',
      sel: -1, fileName: null, fileHandle: null, gOn: false, dirty: false,
    });
    S.bpm = bpmFrom(b) ?? S.bpm;
    normalizeGantungan(S.notes);
    persist();
    render();
    audio.load(S.inst, S.laras);
  }
  function loadBerkas(id) {
    const b = readBerkas().find((x) => x.id === id);
    if (!b) { renderBerkas(); return; }
    const notes = b.notes.map((x) => (x && Number.isInteger(x.o) ? { ...x, o: clampOct(x.o) } : x));
    if (firstInvalid(notes) >= 0) { notif('Berkas ini rusak dan tidak dapat dimuat.'); return; }
    if (!confirmDiscard()) return;
    applyDoc(b, notes);
    clearUrl();
    $('#berkasDlg').close();
    status(`Berkas "${b.name}" dimuat`);
  }
  function deleteBerkas(id) {
    const list = readBerkas();
    const b = list.find((x) => x.id === id);
    if (!b) { renderBerkas(); return; }
    if (!confirm(`Hapus berkas "${b.name}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    try { writeBerkas(list.filter((x) => x.id !== id)); } catch { /* */ }
    renderBerkas();
    status(`Berkas "${b.name}" dihapus`);
  }
  $('#berkasList').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.berkasLoad) loadBerkas(t.dataset.berkasLoad);
    else if (t.dataset.berkasDel) deleteBerkas(t.dataset.berkasDel);
  });

  function newFile() {
    if (!confirmDiscard()) return;
    if (player || starting) stopPlay();
    pushUndo();
    Object.assign(S, { notes: [], title: '', sel: -1, fileName: null, fileHandle: null, gOn: false });
    persist();
    render();
    S.dirty = false;
    persist();
    clearUrl();
    status('Berkas baru');
    renderUI();
  }

  async function openFile() {
    if (!confirmDiscard()) return;
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({
          types: [{ description: 'Notasi GND', accept: { 'text/plain': ['.gnd'] } }],
        });
        const f = await h.getFile();
        loadText(await f.text(), f.name, h);
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
        // mis. dalam iframe: jatuh ke input file biasa
      }
    }
    $('#fileInput').click();
  }

  function loadText(text, name, handle = null) {
    if (!/\.gnd$/i.test(name)) { notif('Format berkas salah (harus .gnd).'); return; }
    try {
      const { doc, octFixed } = parse(text);
      if (player || starting) stopPlay();
      pushUndo();
      Object.assign(S, doc, { sel: -1, fileName: name, fileHandle: handle, gOn: false });
      S.dirty = octFixed > 0;
      persist();
      clearUrl();
      render();
      status(`Berkas "${name}" dibuka`);
      if (octFixed) notif(`${octFixed} notasi beroktaf 1/5 (dua titik) disesuaikan ke oktaf rendah/tinggi: notasi Bali hanya mengenal satu titik.`, 'info');
      audio.load(S.inst, S.laras);
    } catch (e) {
      notif(`Sistem tidak dapat membaca berkas. ${e.message}`);
    }
  }

  async function writeHandle(h, text) {
    if (h.queryPermission && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted') {
      if ((await h.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new DOMException('Izin ditolak', 'NotAllowedError');
    }
    const w = await h.createWritable();
    await w.write(text);
    await w.close();
  }

  let saving = false;
  async function saveFile() {
    if (saving) return;
    saving = true;
    const version = editVersion;
    const text = serialize();
    const suggested = S.fileName || `${safeFileBase(S.title, 'notasi')}.gnd`;
    try {
      let done = false;
      if (window.showSaveFilePicker) {
        try {
          let h = S.fileHandle;
          if (h) {
            try { await writeHandle(h, text); done = true; } catch (e) {
              if (e.name === 'AbortError') throw e;
              notif(`Tidak dapat menulis ke "${h.name}" (izin ditolak). Pilih lokasi simpan.`, 'info');
              h = null;
            }
          }
          if (!done) {
            h = await window.showSaveFilePicker({
              suggestedName: suggested,
              types: [{ description: 'Notasi GND', accept: { 'text/plain': ['.gnd'] } }],
            });
            await writeHandle(h, text);
            done = true;
          }
          S.fileHandle = h;
          S.fileName = h.name;
        } catch (e) {
          if (e.name === 'AbortError') return;     // pengguna membatalkan: tetap kotor
          done = false;                             // picker tidak tersedia/ditolak: unduh saja
        }
      }
      if (!done) {
        download(new Blob([text], { type: 'text/plain;charset=utf-8' }), suggested);
        S.fileName = suggested;
        S.fileHandle = null;
      }
      S.dirty = editVersion !== version;      // ada edit baru selama menyimpan: tetap kotor
      persist();
      clearUrl();
      status(S.dirty ? 'Tersimpan (ada perubahan baru yang belum disimpan)' : 'Berkas berhasil disimpan');
      notif('Berkas tersimpan.', 'info');
      renderUI();
    } catch (e) {
      notif(`Gagal menyimpan: ${e.message}`);
    } finally {
      saving = false;
    }
  }

  function download(blob, name) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // Lembar cetak dipecah per baris notasi: setiap baris menjadi SVG sendiri yang memotong
  // (viewBox) gambar utuh yang sama, sehingga satu baris tidak pernah terbelah di pergantian
  // halaman. Gambar utuh hanya ada sekali (<g id="x-all">) dan dirujuk lewat <use>.
  function buildPrintSheet() {
    const { defs, body, lines } = buildSVG({ clean: true, parts: true });
    const bands = [[0, TOP + 68]];                          // kepala + baris pertama
    for (let l = 1; l < lines; l++) bands.push([TOP - 32 + l * LINE_H, TOP + 68 + l * LINE_H]);
    const ns = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
    const label = esc(S.title ? `Notasi ${S.title}` : 'Lembar notasi');
    return `<svg ${ns} class="print-defs" width="0" height="0" aria-hidden="true"><defs>${defs.replace(/^<defs>|<\/defs>$/g, '')}<g id="x-all">${body}</g></defs></svg>` +
      bands.map(([y0, y1], i) =>
        `<svg ${ns} class="print-row" role="img" aria-label="${label}, baris ${i + 1}" width="${SHEET_W}" height="${y1 - y0}" viewBox="0 ${y0} ${SHEET_W} ${y1 - y0}"><use href="#x-all" xlink:href="#x-all"/></svg>`).join('');
  }

  // cetak: lembar bersih (tanpa kursor/pilihan) juga saat mencetak dari menu peramban
  let printing = false;
  window.addEventListener('beforeprint', () => {
    if (!ready) return;
    if (player || starting) stopPlay();
    printing = true;
    $('#sheet').innerHTML = buildPrintSheet();
  });
  window.addEventListener('afterprint', () => {
    if (!printing) return;
    printing = false;
    render();
  });
  function printSheet() {
    if (!ready) return;
    window.print();
  }

  // ---------- share (gending di server, alamat /#/abcdefgh) ----------
  // Isi gending disimpan share.php sebagai data/<8 huruf>.json dan tidak pernah diubah lagi.
  // Alamat share hanya tampil selama isi editor sama persis dengan isi di server: persist()
  // membersihkannya begitu isi berubah, dan share berikutnya mendapat nama baru.
  const SHARE_API = 'share.php';
  let shared = null;             // {id, sig} share terakhir yang dibuat/dimuat
  let urlSig = null;             // isi yang diwakili alamat saat ini; null = alamat tanpa share
  let routeToken = 0;            // naik saat pemuatan yang sedang berjalan harus diabaikan
  let sharing = false;

  const shareDoc = () => ({
    title: S.title.replace(/[;\u0000-\u001f]/g, ''), laras: S.laras, inst: S.inst, bpm: S.bpm, notes: S.notes.map(cleanNote),
  });
  const shareSig = () => JSON.stringify(shareDoc());
  const bareUrl = () => location.href.split('#')[0];

  function clearUrl() {
    urlSig = null;
    routeToken++;
    if (!IS_DESKTOP && location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  async function callShare(url, opt) {
    let res;
    try { res = await fetch(url, { cache: 'no-store', ...opt }); } catch { throw new Error('Server tidak dapat dihubungi. Periksa koneksi internet.'); }
    let body = null;
    try { body = await res.json(); } catch { /* bukan JSON: PHP tidak berjalan */ }
    if (res.ok && body) return body;
    const err = new Error(body?.error || 'Fitur Share tidak tersedia di server ini (perlu PHP).');
    err.missing = !!body && (res.status === 404 || res.status === 400);
    throw err;
  }

  // Safari hanya mengizinkan penyalinan yang dimulai saat klik, jadi clipboard diberi Promise
  async function copyLink(linkP) {
    const blobP = linkP.then((t) => new Blob([t], { type: 'text/plain' }));
    blobP.catch(() => {});                   // galat share sudah dilaporkan share()
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blobP })]);
      return true;
    } catch { /* coba cara lain */ }
    const text = await linkP;
    try { await navigator.clipboard.writeText(text); return true; } catch { /* mis. bukan HTTPS */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* */ }
    ta.remove();
    return ok;
  }

  async function share() {
    if (IS_DESKTOP || sharing) return;
    if (!S.notes.length) { notif('Belum ada notasi untuk di-share.'); return; }
    sharing = true;
    const btn = $('#shareBtn');
    btn.setAttribute('aria-busy', 'true');
    const doc = shareDoc(), sig = JSON.stringify(doc);
    status('Menyimpan gending ke server…');
    try {
      const idP = shared?.sig === sig ? Promise.resolve(shared.id)
        : callShare(SHARE_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: sig }).then((r) => {
          if (!/^[a-z]{8}$/.test(r.id)) throw new Error('Jawaban server tidak dikenali.');
          return r.id;
        });
      const linkP = idP.then((id) => `${bareUrl()}#/${id}`);
      const copied = Promise.race([copyLink(linkP).catch(() => false), linkP.then(() => new Promise((r) => setTimeout(r, 3000, false)), () => false)]);
      const id = await idP;
      shared = { id, sig };
      if (shareSig() === sig) {              // tidak diubah selama proses kirim
        routeToken++;
        urlSig = sig;
        history.replaceState(null, '', `#/${id}`);
      }
      const link = await linkP;
      status('Gending di-share');
      notif(await copied ? `Link disalin: ${link}` : `Gending tersimpan. Salin link ini: ${link}`, 'info');
    } catch (e) {
      status('Share gagal');
      notif(`Gagal membagikan gending. ${e.message}`);
    } finally {
      sharing = false;
      btn.removeAttribute('aria-busy');
    }
  }

  // router: /#/abcdefgh memuat gending dari server
  async function route() {
    if (IS_DESKTOP) return;
    const token = ++routeToken;
    urlSig = null;
    if (/^#?\/?$/.test(location.hash)) return;
    const id = /^#\/([a-z]{8})\/?$/.exec(location.hash)?.[1];
    if (!id) { clearUrl(); notif('Link gending tidak valid.'); return; }
    urlSig = shareSig();                     // mengedit selama memuat membatalkan pemuatan
    if (shared?.id === id && shared.sig === urlSig) return;
    status('Memuat gending dari server…');
    try {
      const doc = await callShare(`${SHARE_API}?id=${id}`);
      if (token !== routeToken) return;
      loadShared(id, doc);
    } catch (e) {
      if (token !== routeToken) return;
      if (e.missing) clearUrl();             // gangguan jaringan: alamat dibiarkan agar bisa dimuat ulang
      status('Gending gagal dimuat');
      notif(`Gending tidak dapat dimuat. ${e.message}`);
    }
  }
  function loadShared(id, doc) {
    const notes = Array.isArray(doc.notes) ? doc.notes : [];
    if (!notes.length || firstInvalid(notes) >= 0) { clearUrl(); notif('Gending ini rusak dan tidak dapat dimuat.'); return; }
    const before = shareSig();
    const incoming = JSON.stringify({ title: doc.title, laras: doc.laras, inst: doc.inst, bpm: doc.bpm, notes: notes.map(cleanNote) });
    if (incoming !== before) {               // sama = halaman dimuat ulang: nama berkas dan status draf dipertahankan
      if (!archiveDraft()) { clearUrl(); return; }
      urlSig = null;
      applyDoc(doc, notes);
    }
    const sig = shareSig();
    shared = { id, sig };
    urlSig = sig;
    status(`Gending "${S.title.trim() || 'tanpa judul'}" dimuat`);
  }
  if (!window.gndDesktop) window.addEventListener('hashchange', route);

  // ---------- simpan otomatis ----------
  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        notes: S.notes, title: S.title, laras: S.laras, inst: S.inst, bpm: S.bpm,
        btnSound: S.btnSound, colSound: S.colSound, colVol: S.colVol, trueOct: S.trueOct, zoom: S.zoom, fileName: S.fileName, dirty: S.dirty,
      }));
    } catch { /* storage penuh/terkunci */ }
    if (urlSig !== null && shareSig() !== urlSig) clearUrl();     // isi tidak lagi sama dengan yang di-share
  }
  function loadDraft() {
    let o;
    try { o = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return; }
    if (!o || typeof o !== 'object') return;
    // draf versi lama bisa berisi oktaf 1/5: sesuaikan dulu sebelum divalidasi
    const arr = Array.isArray(o.notes)
      ? o.notes.map((x) => (x && Number.isInteger(x.o) ? { ...x, o: clampOct(x.o) } : x)) : null;
    if (arr && firstInvalid(arr) < 0) {
      S.notes = arr.map(cleanNote);
      normalizeGantungan(S.notes);
    }
    S.title = typeof o.title === 'string' ? o.title.replace(/[;\r\n]/g, '').slice(0, 120) : '';
    S.laras = normLaras(o.laras);
    if (S.laras !== 'Gambangan' && hasPemero(S.notes)) S.laras = 'Gambangan';
    S.inst = o.inst === 'jublag' ? 'jublag' : 'gangsa';
    S.bpm = bpmFrom(o) ?? S.bpm;
    if (typeof o.btnSound === 'boolean') S.btnSound = o.btnSound;
    if (typeof o.trueOct === 'boolean') S.trueOct = o.trueOct;
    if (typeof o.colSound === 'boolean') S.colSound = o.colSound;
    if (Number.isFinite(o.colVol)) S.colVol = Math.min(1, Math.max(0, Math.round(o.colVol * 20) / 20));
    if (Number.isFinite(o.zoom)) S.zoom = clampZoom(o.zoom);
    if (typeof o.fileName === 'string') S.fileName = o.fileName;
    // berkas tidak bisa dibuka ulang otomatis, jadi draf yang belum disimpan tetap ditandai kotor
    S.dirty = typeof o.dirty === 'boolean' ? o.dirty : S.notes.length > 0;
  }

  // ---------- events ----------
  const actions = {
    new: newFile,
    open: openFile,
    save: () => saveFile(),
    share,
    theme: toggleTheme,
    berkas: openBerkas,
    print: printSheet,
    undo, redo,
    help: openHelp,
    about: () => { const d = $('#aboutDlg'); if (!d.open) d.showModal(); },
    download: openDownload,
    update: openUpdate,
    delete: deleteNote,
    deselect: () => select(-1),
    play: startPlay,
    stop: () => stopPlay(),
    tempoUp: () => setTempo((Math.floor(S.bpm / BPM_STEP) + 1) * BPM_STEP),
    tempoDown: () => setTempo((Math.ceil(S.bpm / BPM_STEP) - 1) * BPM_STEP),
    zoomIn: () => stepZoom(1),
    zoomOut: () => stepZoom(-1),
    zoomReset: () => setZoom(1),
    zoomFit: fitZoom,
  };
  function setLaras(l) {
    if (S.laras === l) return;
    if (l !== 'Gambangan' && hasPemero(S.notes)) {
      notif('Notasi memakai nada deung/daing yang hanya ada di laras Gambangan. Hapus nada itu dulu.');
      return;
    }
    pushUndo();
    S.laras = l;
    status(`Laras ${l}`);
    changed();
    audio.load(S.inst, S.laras);
  }
  function setInst(i) {
    if (S.inst === i) return;
    if (player || starting) stopPlay();
    S.inst = i;
    persist();
    status(`Instrumen ${i}`);
    render();                       // tanda "di luar rentang bilah" bergantung pada instrumen
    audio.load(S.inst, S.laras);
  }
  function openHelp() {
    const d = $('#helpDlg');
    if (!d.open) d.showModal();
  }
  function setTempo(bpm) {
    const v = Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)));
    if (v === S.bpm) return;
    S.bpm = v;
    persist();
    status(`Tempo ${v} BPM`);
    const wasPlaying = !!player;
    if (wasPlaying) stopPlay();
    renderUI();
    if (wasPlaying) startPlay();
  }

  // Tombol/checkbox tidak dibiarkan memegang fokus setelah diklik dengan mouse, supaya
  // tombol Spasi (putar) tidak sekaligus "mengklik" tombol yang terakhir disentuh.
  const blurControl = (el) => { if (el && el.matches('button, input[type=checkbox]')) el.blur(); };

  // ---------- menu offcanvas (tampilan mobile) ----------
  const drawer = $('#drawer'), scrim = $('#scrim'), menuBtn = $('#menuBtn');
  const mobileMQ = window.matchMedia('(max-width: 767px), (max-height: 540px)');
  function setDrawer(open) {
    open = open && mobileMQ.matches;
    drawer.classList.toggle('open', open);
    scrim.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    if (open) drawer.querySelector('.menu button:not(:disabled)')?.focus();
  }
  menuBtn.addEventListener('click', () => setDrawer(!drawer.classList.contains('open')));
  scrim.addEventListener('click', () => setDrawer(false));
  // pilih menu: tutup laci dulu (dialog yang dibuka menu tampil di atasnya)
  drawer.addEventListener('click', (e) => { if (e.target.closest('.menu button')) setDrawer(false); });
  mobileMQ.addEventListener?.('change', () => setDrawer(false));

  // ---------- panel ringkas (tampilan mobile) ----------
  // Panel hanya berisi nada, oktaf, durasi, ▶ ■ ⌫, dan tombol ⋯. Kontrol lain (judul, gantungan,
  // tanda, tempo, pengaturan) ada di lembar bawah yang dibuka tombol ⋯.
  // Tempo pindah ke lembar itu agar baris ▶ ■ ⌫ ⋯ tetap ringkas; dikembalikan di layar lain.
  const sheet = $('#ptabBody'), moreBtn = $('#moreBtn'), moreScrim = $('#moreScrim');
  function placeTempo() {
    const tempo = $('.tempo'), grp = $('#tempoGroup');
    if (mobileMQ.matches) grp.append(tempo); else $('.transport').append(tempo);
    grp.hidden = !mobileMQ.matches;
  }
  function setMore(open) {
    open = open && mobileMQ.matches;
    sheet.classList.toggle('open', open);
    moreScrim.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(open));
    if (open) { sheet.scrollTop = 0; $('#moreClose').focus(); }
  }
  moreBtn.addEventListener('click', () => setMore(!sheet.classList.contains('open')));
  $('#moreClose').addEventListener('click', () => { setMore(false); moreBtn.focus(); });
  moreScrim.addEventListener('click', () => setMore(false));
  mobileMQ.addEventListener?.('change', () => { placeTempo(); setMore(false); });
  placeTempo();

  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const ctl = e.target.closest('button, input[type=checkbox]');
    if (e.detail > 0) setTimeout(() => blurControl(ctl), 0);   // hanya klik pointer, bukan keyboard
    const act = e.target.closest('[data-act]');
    if (act) {
      if (act.disabled) return;
      actions[act.dataset.act]?.();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled || b.closest('dialog')) return;
    if (b.dataset.n) inputNote(b.dataset.n);
    else if (b.dataset.o) setOctave(+b.dataset.o);
    else if (b.dataset.d) setDuration(+b.dataset.d);
    else if (b.dataset.g) { S.gCount = +b.dataset.g; renderUI(); }
    else if (b.dataset.k) setMark(+b.dataset.k);
    else if (b.dataset.r) setRepeat(+b.dataset.r);
    else if (b.dataset.l) setLaras(b.dataset.l);
    else if (b.dataset.i) setInst(b.dataset.i);
  });

  $('#sheet').addEventListener('click', (e) => {
    const hit = e.target.closest('.note-hit');
    select(hit ? +hit.dataset.i : -1, true);
  });
  $('#tempoVal').addEventListener('click', () => setTempo(BPM_STD));
  $('#tempoVal').addEventListener('keydown', (e) => { if (e.key === 'Enter') setTempo(BPM_STD); });
  $('#gOn').addEventListener('change', (e) => { S.gOn = e.target.checked; renderUI(); });
  $('#btnSound').addEventListener('change', (e) => { S.btnSound = e.target.checked; persist(); });
  $('#colSound').addEventListener('change', (e) => { S.colSound = e.target.checked; persist(); renderUI(); });
  $('#colVol').addEventListener('input', (e) => {
    S.colVol = Math.min(1, Math.max(0, +e.target.value / 100));
    $('#colVolVal').textContent = `${Math.round(S.colVol * 100)}%`;
    persist();
  });
  // lepas slider: dengarkan contoh bunyi kempur pada volume baru
  $('#colVol').addEventListener('change', () => { if (S.btnSound && !player) audio.mark(2); });
  $('#trueOct').addEventListener('change', (e) => {
    if (player || starting) stopPlay();
    S.trueOct = e.target.checked;
    persist();
    renderUI();
  });

  const title = $('#title');
  let titleSnap = null;
  title.addEventListener('focus', () => { titleSnap = snapshot(); });
  title.addEventListener('input', () => {
    const clean = title.value.replace(/[;\r\n]/g, '');
    if (clean !== title.value) {
      const pos = title.selectionStart - (title.value.length - clean.length);
      title.value = clean;
      title.setSelectionRange(Math.max(0, pos), Math.max(0, pos));
    }
    S.title = clean;
    S.dirty = true;
    editVersion++;
    persist();
    render();
  });
  title.addEventListener('blur', () => {
    if (titleSnap && titleSnap.data !== snapshot().data) pushUndo(titleSnap);
    titleSnap = null;
    renderUI();
  });
  title.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') title.blur(); });

  $('#fileInput').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { loadText(await f.text(), f.name); } catch { notif('Berkas tidak dapat dibaca.'); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const tgt = e.target instanceof Element ? e.target : document.body;
    const inText = !!tgt.closest('input[type=text], textarea, [contenteditable="true"]');
    const inDialog = !!tgt.closest('dialog[open]') || !!$('dialog[open]');
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    if (inDialog) return;
    if (sheet.classList.contains('open') && e.key === 'Escape') {   // lembar "lainnya": Esc menutup
      e.preventDefault(); setMore(false); moreBtn.focus(); return;
    }
    if (drawer.classList.contains('open')) {     // laci menu terbuka: Esc menutup, pintasan lain diabaikan
      if (e.key === 'Escape') { e.preventDefault(); setDrawer(false); menuBtn.focus(); }
      return;
    }
    // panah/Home/End di slider volume dipakai slider itu sendiri
    if (tgt.matches('input[type=range]') && /^(Arrow|Home$|End$|Page)/.test(e.key)) return;
    if (mod) {
      const lk = k.toLowerCase();
      // undo/redo bawaan dipakai di dalam kolom teks
      if (!inText && lk === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (!inText && lk === 'y') { e.preventDefault(); redo(); }
      else if (lk === 's') { e.preventDefault(); title.blur(); saveFile(); }
      else if (lk === 'o') { e.preventDefault(); openFile(); }
      else if (lk === 'p') { e.preventDefault(); title.blur(); printSheet(); }
      else if (lk === 'n' && e.altKey) { e.preventDefault(); newFile(); }
      else if (!e.altKey && (k === '=' || k === '+')) { e.preventDefault(); stepZoom(1); }
      else if (!e.altKey && (k === '-' || k === '_')) { e.preventDefault(); stepZoom(-1); }
      else if (!e.altKey && k === '0') { e.preventDefault(); setZoom(1); }
      return;
    }
    if (inText || e.altKey) return;
    // Spasi/Enter pada tombol/checkbox yang sedang fokus dibiarkan bekerja seperti biasa
    // (aksesibilitas keyboard), kecuali Spasi yang kita pakai untuk putar/henti.
    const onControl = tgt.matches('button, input[type=checkbox], a, [tabindex]');
    const lk = k.length === 1 ? k.toLowerCase() : k;
    if (lk === ' ') {
      e.preventDefault();
      if (!e.repeat) (player || starting) ? stopPlay() : startPlay();
      return;
    }
    if (onControl && k === 'Enter') return;
    const kn = k.length === 1 ? keyNote(S.laras, lk) : null;
    if (kn) {
      e.preventDefault();
      if (!kn.n) { notif('Huruf ini (deung/daing) hanya dipakai di laras Gambangan.'); return; }
      if (kn.o && kn.o !== S.oct) { S.oct = kn.o; renderUI(); }     // oktaf ikut baris huruf
      inputNote(kn.n);
    }
    else if (/^[1-8]$/.test(k)) { e.preventDefault(); setDuration(+k - 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); setOctave(S.oct + 1); }
    else if (k === 'ArrowDown') { e.preventDefault(); setOctave(S.oct - 1); }
    else if (k === 'ArrowLeft') {
      e.preventDefault();
      if (S.notes.length) select(S.sel < 0 ? S.notes.length - 1 : Math.max(0, S.sel - 1));
    } else if (k === 'ArrowRight') {
      e.preventDefault();
      if (S.sel >= 0) select(S.sel + 1 < S.notes.length ? S.sel + 1 : -1);
    } else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); if (!e.repeat || S.sel < 0) deleteNote(); }
    else if (k === 'Escape') { if (player || starting) stopPlay(); else select(-1); }
    else if (lk === 'l') { if (S.sel < 0) { S.gOn = !S.gOn; renderUI(); } }
    else if (k === '[') { e.preventDefault(); setRepeat(1); }
    else if (k === ']') { e.preventDefault(); setRepeat(2); }
    else if (k === '-') { e.preventDefault(); setMark(1); }
    else if (k === '+' || k === '=') { e.preventDefault(); setMark(2); }
    else if (k === '(' || k === ')' || k === '0') { e.preventDefault(); setMark(3); }
    else if (k === ',') { e.preventDefault(); setLaras('Pelog'); }
    else if (k === '.') { e.preventDefault(); setLaras('Slendro'); }
    else if (k === '/') { e.preventDefault(); setLaras('Gambangan'); }
    else if (k === ';') { e.preventDefault(); setInst('gangsa'); }
    else if (k === "'") { e.preventDefault(); setInst('jublag'); }
    else if (k === '?') { openHelp(); }
  });
  // cegah Spasi "mengklik" tombol/checkbox yang fokus (klik terjadi saat keyup)
  document.addEventListener('keyup', (e) => {
    if (e.key === ' ' && e.target instanceof Element && e.target.matches('button, input[type=checkbox]')) e.preventDefault();
  });

  // muat suara setelah interaksi pertama (kebijakan autoplay peramban)
  const warm = () => {
    audio.load(S.inst, S.laras).then((ok) => { if (!ok) warnSound(); });
    document.removeEventListener('pointerdown', warm);
    document.removeEventListener('keydown', warm);
  };
  document.addEventListener('pointerdown', warm);
  document.addEventListener('keydown', warm);

  // Ctrl/Cmd + roda tetikus (juga cubit di trackpad) di atas kertas = zoom, berpusat di kursor
  let wheelAcc = 0;
  $('#sheetWrap').addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    wheelAcc += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (Math.abs(wheelAcc) < 40) return;
    stepZoom(wheelAcc < 0 ? 1 : -1, { x: e.clientX, y: e.clientY });
    wheelAcc = 0;
  }, { passive: false });

  // ---------- PWA & download ----------
  // Versi desktop (Electron) memasang window.gndDesktop lewat preload: di sana menu Download dan
  // service worker tidak dipakai, menu tetap seperti versi web biasa.
  const IS_DESKTOP = !!window.gndDesktop;
  const DOWNLOADS = [
    { id: 'win-x64', os: 'win', label: 'Windows 10/11 (64-bit)', kind: 'Installer .exe' },
    { id: 'mac-arm64', os: 'mac', label: 'macOS — Apple Silicon (M1 dan sesudahnya)', kind: 'Image disk .dmg' },
    { id: 'mac-x64', os: 'mac', label: 'macOS — Intel', kind: 'Image disk .dmg' },
    { id: 'linux-deb', os: 'linux', label: 'Ubuntu / Debian (64-bit)', kind: 'Paket .deb' },
    { id: 'linux-appimage', os: 'linux', label: 'Linux lain (64-bit)', kind: 'AppImage' },
  ];
  const userOS = (() => {
    const p = `${navigator.userAgentData?.platform || ''} ${navigator.platform || ''} ${navigator.userAgent}`.toLowerCase();
    if (/iphone|ipad|ipod|android/.test(p)) return 'mobile';
    if (/win/.test(p)) return 'win';
    if (/mac/.test(p)) return 'mac';
    if (/linux|x11|cros/.test(p)) return 'linux';
    return '';
  })();
  const fmtSize = (b) => (b >= 1e6 ? `${(b / 1048576).toFixed(0)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  let installEvt = null;
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; updatePwaState(); });
  window.addEventListener('appinstalled', () => { installEvt = null; updatePwaState(); notif('Aplikasi GND Bali terpasang.', 'info'); });

  function updatePwaState() {
    const btn = $('#pwaInstall'), st = $('#pwaState');
    if (!btn) return;
    btn.hidden = !installEvt || isStandalone();
    const ua = navigator.userAgent;
    st.textContent = isStandalone() ? 'Anda sedang memakai aplikasi yang sudah terpasang.'
      : installEvt ? ''
      : !window.isSecureContext ? 'Pemasangan memerlukan situs HTTPS (atau localhost).'
      : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
        ? 'Di iPhone/iPad: ketuk tombol Bagikan di Safari, lalu pilih "Tambah ke Layar Utama".'
      : /firefox/i.test(ua) ? 'Firefox belum bisa memasang aplikasi web. Pakai Chrome atau Edge, atau unduh versi desktop di bawah.'
      : /safari/i.test(ua) && !/chrome|chromium|edg/i.test(ua) ? 'Di Safari (macOS Sonoma ke atas): pilih menu File → "Add to Dock".'
      : 'Tombol pasang belum tersedia. Mungkin aplikasi sudah terpasang; bila belum, pakai ikon pasang di bilah alamat browser (Chrome/Edge).';
  }
  $('#pwaInstall')?.addEventListener('click', async () => {
    if (!installEvt) return;
    const evt = installEvt;
    installEvt = null;
    await evt.prompt();
    await evt.userChoice.catch(() => null);
    updatePwaState();
  });

  let dlLoaded = false;
  async function loadDownloads() {
    if (dlLoaded) return;
    const list = $('#dlList'), st = $('#dlState');
    let info = null;
    try {
      const r = await fetch('download/latest.json', { cache: 'no-store' });
      if (r.ok) info = await r.json();
    } catch { /* luring atau belum diunggah */ }
    list.innerHTML = DOWNLOADS.map((d) => {
      const f = info?.files?.[d.id];
      const href = f && new URL(f.file, new URL(info.base || 'download/', location.href)).href;
      return `<li class="${d.os === userOS ? 'mine' : ''}"><span class="dl-name">${esc(d.label)}<small>${esc(d.kind)}${f?.size ? ` · ${fmtSize(f.size)}` : ''}</small></span>` +
        (href ? `<a class="btn" href="${esc(href)}" download>Unduh</a>` : '<span class="na">belum tersedia</span>') + '</li>';
    }).join('');
    st.textContent = info ? `Versi ${info.version}${info.date ? ` (${info.date})` : ''}.${userOS && userOS !== 'mobile' ? ' Yang ditandai sesuai sistem operasi perangkat ini.' : ''}`
      : 'Daftar unduhan belum tersedia di server ini (atau Anda sedang luring).';
    dlLoaded = !!info;
  }
  function openDownload() {
    const d = $('#downloadDlg');
    if (!d) return;
    updatePwaState();
    loadDownloads();
    if (!d.open) d.showModal();
  }
  // ---------- pembaruan ----------
  // Desktop: rilis terbaru di GitHub diperiksa, diunduh, diverifikasi, lalu dipasang oleh proses
  // utama Electron (desktop/updater.js). Web/PWA: version.json di server dibandingkan dengan
  // APP_VERSION; bila lebih baru, service worker diperbarui lalu halaman dimuat ulang.
  const newerThan = (a, b) => {
    const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
    for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
    return false;
  };
  const currentVersion = () => (IS_DESKTOP && window.gndDesktop.version) || APP_VERSION;
  $('#appVersion').textContent = currentVersion();
  let updBusy = false;
  function updUI({ text, prog, go, page }) {
    if (text !== undefined) $('#updState').textContent = text;
    const p = $('#updProg');
    p.hidden = prog === undefined || prog === null;
    if (prog === -1) p.removeAttribute('value'); else if (prog != null) p.value = prog;
    const g = $('#updGo');
    g.hidden = !go;
    if (go) g.textContent = go;
    const a = $('#updPage');
    a.hidden = !page;
    if (page) a.href = page;
  }
  async function latestWebVersion() {
    const r = await fetch('version.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const v = (await r.json()).version;
    if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error('versi tidak dikenali');
    return v;
  }
  let updAction = null;
  async function checkUpdate() {
    if (updBusy) return;
    updBusy = true;
    updAction = null;
    updUI({ text: 'Memeriksa pembaruan…', prog: -1 });
    try {
      if (IS_DESKTOP) {
        const r = await window.gndDesktop.update.check();
        if (r.error) { updUI({ text: `Tidak dapat memeriksa pembaruan: ${r.error}. Pastikan tersambung ke internet.`, page: r.page }); return; }
        if (!r.newer) { updUI({ text: `Sudah versi terbaru (${r.current}).`, page: r.page }); return; }
        if (!r.asset) { updUI({ text: `Versi ${r.latest} tersedia, tetapi installer untuk sistem ini belum ada. Unduh dari halaman rilis.`, page: r.page }); return; }
        updAction = installDesktopUpdate;
        updUI({ text: `Versi ${r.latest} tersedia (sekarang ${r.current}). Installer ${fmtSize(r.asset.size)} akan diunduh, diperiksa, lalu dipasang. Aplikasi dibuka ulang sesudahnya; draf notasi tetap tersimpan.`, go: 'Perbarui sekarang', page: r.page });
        return;
      }
      const v = await latestWebVersion();
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (!newerThan(v, APP_VERSION)) {
        reg?.update().catch(() => {});
        updUI({ text: `Sudah versi terbaru (${APP_VERSION}).` });
        return;
      }
      updAction = () => applyWebUpdate(reg, v);
      updUI({ text: `Versi ${v} tersedia (sekarang ${APP_VERSION}). Pembaruan diunduh lalu halaman dimuat ulang; draf notasi tetap tersimpan.`, go: 'Perbarui sekarang' });
    } catch (e) {
      updUI({ text: `Tidak dapat memeriksa pembaruan (${e.message || e}). Pastikan tersambung ke internet.` });
    } finally {
      updBusy = false;
    }
  }
  // tunggu service worker baru selesai memasang (mengunduh semua aset) lalu aktif
  function waitForWorker(reg, ms = 120000) {
    return new Promise((res) => {
      const done = () => { clearTimeout(t); res(); };
      const t = setTimeout(done, ms);
      const watch = (w) => {
        if (!w) return false;
        if (w.state === 'activated') { done(); return true; }
        w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') done(); });
        return true;
      };
      if (watch(reg.installing) || watch(reg.waiting)) return;
      reg.addEventListener('updatefound', () => watch(reg.installing), { once: true });
    });
  }
  async function applyWebUpdate(reg, v) {
    updBusy = true;
    updUI({ text: `Mengunduh versi ${v}…`, prog: -1 });
    try {
      if (reg) {
        const wait = waitForWorker(reg);
        await reg.update();
        await wait;
      }
      persist();
      updUI({ text: `Versi ${v} terpasang. Memuat ulang…`, prog: 1 });
      setTimeout(() => location.reload(), 500);
    } catch (e) {
      updBusy = false;
      updUI({ text: `Pembaruan gagal (${e.message || e}). Coba lagi nanti.` });
    }
  }
  async function installDesktopUpdate() {
    updBusy = true;
    persist();
    updUI({ text: 'Mengunduh pembaruan…', prog: 0 });
    const r = await window.gndDesktop.update.install();
    if (r.error) { updBusy = false; updUI({ text: `Pembaruan gagal: ${r.error}. Anda bisa mengunduh installer dari halaman rilis.`, page: r.page }); return; }
    if (r.manual) { updBusy = false; updUI({ text: r.message }); return; }
    updUI({ text: r.quit ? 'Installer berjalan. Aplikasi akan ditutup dan dibuka lagi setelah terpasang…' : 'Pembaruan terpasang. Aplikasi dibuka ulang…', prog: 1 });
  }
  if (IS_DESKTOP && window.gndDesktop.update) {
    window.gndDesktop.update.onProgress(({ phase, got, total }) => {
      if (phase === 'download') updUI({ text: `Mengunduh pembaruan… ${fmtSize(got)}${total ? ` dari ${fmtSize(total)}` : ''}`, prog: total ? got / total : -1 });
      else if (phase === 'install') updUI({ text: 'Checksum cocok. Memasang pembaruan…', prog: -1 });
    });
    window.gndDesktop.update.onAvailable((r) => notif(`Versi ${r.latest} tersedia. Buka Tentang → Periksa pembaruan untuk memperbarui.`, 'info'));
    window.gndDesktop.update.onOpen(() => openUpdate());
  }
  $('#updGo').addEventListener('click', () => { if (!updBusy && updAction) updAction(); });
  function openUpdate() {
    $('#aboutDlg').open && $('#aboutDlg').close();
    const d = $('#updateDlg');
    if (!d.open) d.showModal();
    if (!updBusy) checkUpdate();
  }
  // web/PWA: beri tahu bila ada versi baru di server (sekali, beberapa detik setelah dibuka)
  if (!IS_DESKTOP && location.protocol.startsWith('http')) {
    setTimeout(() => {
      latestWebVersion().then((v) => {
        if (newerThan(v, APP_VERSION)) notif(`Versi ${v} tersedia. Buka Tentang → Periksa pembaruan untuk memperbarui.`, 'info');
      }).catch(() => {});
    }, 5000);
  }

  if (IS_DESKTOP) {
    $$('#shareBtn, .web-only').forEach((el) => el.remove());
    $('#downloadMenu')?.remove();
    $('#downloadDlg')?.remove();
  } else if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  // ---------- tema ----------
  function applyTheme(light) {
    if (light) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    const t = light ? 'gelap' : 'terang';
    $('#themeBtn').title = `Tema ${t}`;
    $('#themeBtn').setAttribute('aria-label', `Ganti ke tema ${t}`);
    $('meta[name=theme-color]').content = light ? '#ffffff' : '#1c2230';
  }
  function toggleTheme() {
    const light = document.documentElement.dataset.theme !== 'light';
    applyTheme(light);
    try { localStorage.setItem(THEME_KEY, light ? 'light' : 'dark'); } catch { /* tema tetap berlaku sampai halaman ditutup */ }
  }

  // ---------- mulai ----------
  applyTheme(document.documentElement.dataset.theme === 'light');
  loadDraft();
  applyZoom();
  renderUI();
  loadGlyphs().then(() => {
    ready = true;
    render();
    status(S.notes.length ? 'Draf dipulihkan' : 'Siap');
    route();
  }).catch(() => {
    status('Gagal memuat aset');
    notif('Aset notasi gagal dimuat. Buka halaman ini lewat server HTTP (lihat README), bukan langsung dari file.');
  });
  // versi desktop: berkas .gnd yang dibuka dari Explorer/Finder/file manager
  window.gndDesktop?.onOpenFile?.(({ name, text }) => { if (confirmDiscard()) loadText(text, name); });
  // PWA terpasang: berkas .gnd yang dibuka dari sistem operasi (file_handlers di manifest)
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async (params) => {
      const h = params.files?.[0];
      if (!h || !confirmDiscard()) return;
      try { const f = await h.getFile(); loadText(await f.text(), f.name, h); } catch { notif('Berkas tidak dapat dibaca.'); }
    });
  }
})();
