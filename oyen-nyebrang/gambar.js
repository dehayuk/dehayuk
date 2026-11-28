"use strict";
// Cached procedural artwork. Coordinate geometry and game rules remain in index.html.
/* ================= SENI (semua digambar dengan kode) ================= */
const INK = "#2b1a10", OL = "rgba(43,26,16,.8)";
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let dpr = 1, C = 40;
function mk(w, h) { const c = document.createElement("canvas"); c.width = max(1, ceil(w)); c.height = max(1, ceil(h || w)); return c; }
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { const x = hex(a), y = hex(b); return "#" + [0, 1, 2].map((i) => ("0" + round(x[i] + (y[i] - x[i]) * t).toString(16)).slice(-2)).join(""); }
const lite = (c, t) => mix(c, "#ffffff", t), dark = (c, t) => mix(c, "#000000", t);
function hsh(n) { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; }
// persegi bersudut bulat; cadangan manual untuk WebView lama tanpa roundRect
function rr(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) { g.roundRect(x, y, w, h, r); return; }
  let tl, tr, br, bl;
  if (Array.isArray(r)) { const n = r.length; tl = r[0]; tr = n > 1 ? r[1] : tl; br = n > 2 ? r[2] : tl; bl = n > 3 ? r[3] : tr; }
  else tl = tr = br = bl = r || 0;
  const m = min(w, h) / 2; tl = min(tl, m); tr = min(tr, m); br = min(br, m); bl = min(bl, m);
  g.moveTo(x + tl, y); g.lineTo(x + w - tr, y); g.arcTo(x + w, y, x + w, y + tr, tr);
  g.lineTo(x + w, y + h - br); g.arcTo(x + w, y + h, x + w - br, y + h, br);
  g.lineTo(x + bl, y + h); g.arcTo(x, y + h, x, y + h - bl, bl);
  g.lineTo(x, y + tl); g.arcTo(x, y, x + tl, y, tl); g.closePath();
}
function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, max(.1, rx), max(.1, ry), 0, 0, TAU); }
function fl(g, col, lw) { g.fillStyle = col; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); } }
// balok bergaya mainan: muka atas + muka selatan lebih gelap (kesan miring 3/4)
function box(g, x, yc, w, dp, h, top, side, r, lw) {
  const yt = yc - dp / 2 - h;
  const material=(color,y,length)=>{if(!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))return color;const c=color.length===4?'#'+[...color.slice(1)].map(v=>v+v).join(''):color,gr=g.createLinearGradient(x,y,x+w*.65,y+length);gr.addColorStop(0,lite(c,.2));gr.addColorStop(.38,c);gr.addColorStop(1,dark(c,.23));return gr;};
  rr(g, x, yt + dp * .4, w, dp * .6 + h, r); fl(g, material(side,yt+dp*.4,dp*.6+h), lw);
  rr(g, x, yt, w, dp, r); fl(g, material(top,yt,dp), lw);
  if(lw){g.save();g.lineWidth=lw*.55;g.strokeStyle='#ffffff75';g.beginPath();g.moveTo(x+r,yt+lw);g.lineTo(x+w-r,yt+lw);g.stroke();g.restore();}
}
function shadow(g, x, y, w, h) { g.fillStyle = "rgba(20,20,45,.22)"; rr(g, x, y, w, h, h / 2); g.fill(); }

/* ---------- Oyen dan kawan-kawan ---------- */
// [id, nama, badan, gelap, belang, dada, mata, pola (0 loreng,1 telon,2 polos,3 batik), aksesori, kepala]
const SKINS = [
  ["oyen", "Oyen", "#ff9a3a", "#e0701c", "#d05a10", "#fff3e0", "#79c94a", 0],
  ["telon", "Belang Telon", "#fff8ee", "#e2d4bf", "#ff9a3a", "#ffffff", "#e8a020", 1],
  ["hitam", "Si Hitam", "#3b3442", "#241f2a", "#514858", "#5a5262", "#ffd23a", 2],
  ["garong", "Kucing Garong", "#9c9ca8", "#72727e", "#56565f", "#dcdce4", "#a8e060", 0, "luka"],
  ["sarung", "Kucing Sarung", "#ffb04a", "#e0851c", "#d06a14", "#fff3e0", "#79c94a", 0, "peci"],
  ["batik", "Kucing Batik", "#c07a3e", "#8a5226", "#5a3212", "#f5dcb0", "#79c94a", 3],
  ["astro", "Oyen Astronot", "#f2f5fb", "#c9d2e0", "#d05a10", "#dfe6f0", "#79c94a", 2, "helm", "#ff9a3a"]
];
const FV = [[0, -1], [0, 1], [-1, 0], [1, 0]];
// kucing di titik tanah (0,0); o: {u, sx, sy, air, tail, mood: 0 biasa, 1 gepeng, 2 basah, 3 senang}
const oyenArt=[0,1,2,3].map(i=>{const im=new Image();im.src='/studio/v2/assets/oyen-'+i+'.webp';return im;});
function drawCat(g, sk, face, o) {
  const art=oyenArt[face===UP?1:face===DOWN?0:face===LEFT?2:3];
  if(sk[0]==='oyen'&&!(o.mood>0)&&art.complete&&art.naturalWidth){const u=o.u,air=(o.air||0)/u;g.save();g.scale(u,u);g.fillStyle='#2b421c40';ell(g,0,-.02,.3*(1-min(.55,air*.8)),.12);g.fill();g.translate(0,-air);g.scale(o.sx||1,o.sy||1);const h=.97,w=h*art.naturalWidth/art.naturalHeight;g.drawImage(art,-w/2,-h,w,h);g.restore();return;}
  const u = o.u, air = (o.air || 0) / u, lw = .045, [fx, fy] = FV[face], upF = face === UP, side = fx;
  const hb = sk[9] || sk[2],fur=(col,x,y,r)=>{const q=g.createRadialGradient(x-r*.35,y-r*.45,.01,x+r*.15,y+r*.15,r*1.4);q.addColorStop(0,lite(col,.35));q.addColorStop(.4,col);q.addColorStop(1,lite(col,-.25));return q;};
  g.save(); g.scale(u, u);
  g.fillStyle = "rgba(30,20,10,.24)"; const ss = 1 - min(.55, air * .8); ell(g, 0, -.02, .33 * ss, .13 * ss); g.fill();
  g.translate(0, -air); g.scale(o.sx || 1, o.sy || 1); g.lineJoin = "round"; g.lineCap = "round";
  const by = -.27, hx = side * .13, hy = upF ? -.6 : -.52, HR = .25;
  const tail = () => {
    const sw = sin(o.tail || 0) * .5, bx = -fx * .2, byy = by - fy * .12 + .05;
    const tx = bx - fx * .2 + (fy ? sw * .3 + .12 : 0), ty = byy - fy * .16 - .22 + (fx ? sw * .1 : 0);
    g.beginPath(); g.moveTo(bx, byy); g.quadraticCurveTo(bx - fx * .28 + (fy ? .2 : 0), byy + .02, tx, ty);
    g.lineWidth = .13; g.strokeStyle = OL; g.stroke(); g.lineWidth = .08; g.strokeStyle = sk[2]; g.stroke();
    g.beginPath(); g.arc(tx, ty, .04, 0, TAU); g.fillStyle = sk[7] === 0 ? sk[4] : sk[3]; g.fill();
  };
  const head = () => {
    for (const e of [-1, 1]) { // telinga
      const ex = hx + e * HR * .62, ey = hy - HR * .55;
      g.beginPath(); g.moveTo(ex - e * HR * .35, ey + HR * .15); g.lineTo(ex + e * HR * .2, ey - HR * .55); g.lineTo(ex + e * HR * .38, ey + HR * .28); g.closePath(); fl(g, hb, lw);
      if (sk[8] === "luka" && e > 0) { g.fillStyle = hb; g.beginPath(); g.arc(ex + e * HR * .14, ey - HR * .3, HR * .1, 0, TAU); g.fill(); }
      g.beginPath(); g.moveTo(ex - e * HR * .15, ey + HR * .1); g.lineTo(ex + e * HR * .14, ey - HR * .3); g.lineTo(ex + e * HR * .24, ey + HR * .18); g.closePath(); g.fillStyle = "#ffb3c1"; g.fill();
    }
    ell(g, hx, hy, HR * 1.08, HR); fl(g, fur(hb,hx,hy,HR), lw*.65);
    if (sk[7] === 0 || sk[9]) { g.strokeStyle = sk[4]; g.lineWidth = .04; for (const e of [-.35, 0, .35]) { g.beginPath(); g.moveTo(hx + e * HR, hy - HR * .95); g.lineTo(hx + e * HR * .8, hy - HR * (upF ? .2 : .55)); g.stroke(); } }
    if (sk[7] === 1) { g.fillStyle = sk[4]; ell(g, hx - HR * .45, hy - HR * .45, HR * .4, HR * .33); g.fill(); g.fillStyle = "#3a2a22"; ell(g, hx + HR * .5, hy - HR * .5, HR * .33, HR * .28); g.fill(); }
    if (sk[7] === 3) batik(g, hx, hy - HR * .3, HR * .8, sk, u);
    if (upF) return;
    const mood = o.mood || 0, ex0 = hx + side * HR * .22, eyY = hy + HR * .02;
    g.fillStyle = "rgba(255,120,140,.35)"; for (const e of [-1, 1]) { ell(g, ex0 + e * HR * .62, eyY + HR * .38, HR * .17, HR * .1); g.fill(); }
    g.fillStyle = sk[5]; ell(g, ex0, hy + HR * .52, HR * .42, HR * .3); g.fill();
    for (const e of [-1, 1]) {
      const x = ex0 + e * HR * .4 * (side && e === side ? 1.08 : side ? .8 : 1), s = side && e !== side ? .8 : 1;
      if (mood === 1) { g.strokeStyle = INK; g.lineWidth = .04; g.beginPath(); g.moveTo(x - HR * .13, eyY - HR * .13); g.lineTo(x + HR * .13, eyY + HR * .13); g.moveTo(x + HR * .13, eyY - HR * .13); g.lineTo(x - HR * .13, eyY + HR * .13); g.stroke(); continue; }
      if (mood === 2) { g.strokeStyle = INK; g.lineWidth = .04; g.beginPath(); g.moveTo(x - HR * .16, eyY + e * HR * .02 - HR * .06); g.lineTo(x + HR * .16, eyY - e * HR * .02 - HR * .06); g.stroke(); g.fillStyle = INK; ell(g, x, eyY + HR * .02, HR * .1, HR * .07); g.fill(); continue; }
      ell(g, x, eyY, HR * .27 * s, HR * .31 * s); fl(g, "#fff", lw * .8);
      g.fillStyle = sk[6]; ell(g, x + side * HR * .06, eyY + HR * .03, HR * .2 * s, HR * .24 * s); g.fill();
      g.fillStyle = "#1a1010"; ell(g, x + side * HR * .09, eyY + HR * .05, HR * .11 * s, HR * .18 * s); g.fill();
      g.fillStyle = "#fff"; ell(g, x + side * HR * .02 - HR * .07, eyY - HR * .1, HR * .07, HR * .07); g.fill();
    }
    if (sk[8] === "luka") { g.strokeStyle = "#e0506a"; g.lineWidth = .03; g.beginPath(); g.moveTo(ex0 - HR * .7, eyY - HR * .45); g.lineTo(ex0 - HR * .15, eyY + HR * .35); g.moveTo(ex0 - HR * .6, eyY - HR * .15); g.lineTo(ex0 - HR * .3, eyY - HR * .25); g.stroke(); }
    const nx = ex0 + side * HR * .1, ny = hy + HR * .38;
    g.beginPath(); g.moveTo(nx - HR * .1, ny - HR * .05); g.lineTo(nx + HR * .1, ny - HR * .05); g.lineTo(nx, ny + HR * .07); g.closePath(); g.fillStyle = "#ff7a92"; g.fill();
    g.strokeStyle = INK; g.lineWidth = .03; g.beginPath();
    if (mood === 2) { g.moveTo(nx - HR * .16, ny + HR * .24); g.quadraticCurveTo(nx, ny + HR * .12, nx + HR * .16, ny + HR * .24); }
    else if (mood === 3) { g.moveTo(nx - HR * .16, ny + HR * .1); g.quadraticCurveTo(nx, ny + HR * .42, nx + HR * .16, ny + HR * .1); g.closePath(); g.fillStyle = "#c83a4a"; g.fill(); }
    else { g.moveTo(nx - HR * .18, ny + HR * .12); g.quadraticCurveTo(nx - HR * .09, ny + HR * .24, nx, ny + HR * .09); g.quadraticCurveTo(nx + HR * .09, ny + HR * .24, nx + HR * .18, ny + HR * .12); }
    g.stroke();
    g.lineWidth = .018; g.strokeStyle = "rgba(43,26,16,.55)";
    for (const e of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(nx + e * HR * .35, ny + HR * .08 + k * HR * .05); g.lineTo(nx + e * HR * .95, ny + k * HR * .14); g.stroke(); }
  };
  const acc = () => {
    if (sk[8] === "peci") { rr(g, hx - HR * .62, hy - HR * 1.12, HR * 1.24, HR * .5, [HR * .25, HR * .25, HR * .08, HR * .08]); fl(g, "#262028", lw); g.fillStyle = "#d9a53a"; g.fillRect(hx - HR * .6, hy - HR * .72, HR * 1.2, HR * .07); }
    if (sk[8] === "helm") {
      ell(g, hx, hy - HR * .08, HR * 1.42, HR * 1.36); g.fillStyle = "rgba(170,225,255,.28)"; g.fill(); g.lineWidth = .06; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke();
      g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = .04; g.beginPath(); g.arc(hx, hy - HR * .08, HR * 1.1, -2.6, -1.9); g.stroke();
      g.strokeStyle = INK; g.lineWidth = .025; g.beginPath(); g.moveTo(hx + HR * .9, hy - HR * 1.1); g.lineTo(hx + HR * 1.1, hy - HR * 1.6); g.stroke(); g.fillStyle = "#ff4d5e"; ell(g, hx + HR * 1.1, hy - HR * 1.62, .04, .04); g.fill();
    }
  };
  const tailBehind = fy >= 0 || fx !== 0;
  if (upF) head();
  if (tailBehind) tail();
  ell(g, 0, by, .29, .25); fl(g, fur(sk[2],0,by,.29), lw*.65);
  if (sk[7] === 0) { g.strokeStyle = sk[4]; g.lineWidth = .05; for (const e of [-.12, .02, .16]) { g.beginPath(); g.arc(0, by + e - .18, .2, .25 * PI, .75 * PI); g.stroke(); } }
  if (sk[7] === 1) { g.fillStyle = sk[4]; ell(g, -.12, by - .06, .12, .09); g.fill(); g.fillStyle = "#3a2a22"; ell(g, .13, by + .05, .1, .08); g.fill(); }
  if (sk[7] === 3) batik(g, 0, by, .2, sk, u);
  if (sk[8] === "peci") { g.save(); ell(g, 0, by, .29, .25); g.clip(); for (let k = 0; k < 6; k++) { g.fillStyle = k & 1 ? "#1f7a4a" : "#7a2438"; g.fillRect(-.3 + k * .1, by + .02, .1, .3); } g.fillStyle = "rgba(255,230,120,.5)"; g.fillRect(-.3, by + .1, .6, .03); g.restore(); ell(g, 0, by, .29, .25); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); }
  if (sk[8] === "helm") { g.fillStyle = "#ff8a2a"; rr(g, -.08, by - .02, .16, .1, .02); g.fill(); }
  if (!upF) { g.fillStyle = sk[5]; ell(g, side * .1, by + .02, .14, .12); g.fill(); }
  for (const e of [-1, 1]) { ell(g, e * .13 + side * .06, -.05, .08, .055); fl(g, sk[7] === 2 && !sk[9] ? sk[3] : sk[5], lw * .8); }
  if (!tailBehind) tail();
  if (!upF) head();
  acc();
  g.restore();
}
function batik(g, x, y, r, sk) { // motif kawung sederhana
  g.fillStyle = sk[5];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    if ((i + j) & 1) continue; const cx = x + i * r * .6, cy = y + j * r * .45;
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; ell(g, cx + cos(a) * .035, cy + sin(a) * .035, .03, .018); g.fill(); }
  }
}

/* ---------- kendaraan (menghadap kanan; dibalik saat melaju ke kiri) ---------- */
const VCOL = ["#38a1f0", "#46c24a", "#ffc21a", "#ef4a5a", "#ff8a2a", "#a06cf0"];
const HELM = ["#ff4d5e", "#ffd23a", "#38a1f0", "#46c24a", "#ffffff", "#a06cf0"];
const GLASS = "#2e4466";
let VSPR = new Map();
function wheel(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); fl(g, "#232228", r * .25); g.beginPath(); g.arc(x, y, r * .42, 0, TAU); g.fillStyle = "#9aa0ab"; g.fill(); }
function person(g, x, yc, u, shirt, hat) {
  box(g, x - u * .13, yc, u * .26, u * .22, u * .3, lite(shirt, .2), shirt, u * .08, u * .035);
  const hy = yc - u * .46;
  if (hat === 1) { g.beginPath(); g.moveTo(x - u * .2, hy + u * .02); g.lineTo(x, hy - u * .14); g.lineTo(x + u * .2, hy + u * .02); g.closePath(); fl(g, "#e8c25a", u * .03); }
  else { g.beginPath(); g.arc(x, hy, u * .11, 0, TAU); fl(g, "#f0b88a", u * .03); if (hat) { g.beginPath(); g.arc(x, hy - u * .02, u * .12, PI, 0); fl(g, hat, u * .03); } }
}
function vehSprite(ty, ci) {
  const key = ty * 10 + ci; let s = VSPR.get(key); if (s) return s;
  const len = VT[ty][1], u = C, W = (len + .3) * u, H = 1.75 * u, cv = mk(W * dpr, H * dpr), g = cv.getContext("2d");
  g.scale(dpr * u, dpr * u); g.lineJoin = "round";
  const x0 = .15, L = len, yc = 1.25, col = VCOL[ci], lw = .04;
  shadow(g, x0 + .06, yc - .12, L, .5);
  const side = (h, dp) => yc + dp / 2 - h; // tepi atas muka selatan
  if (ty === 1 || ty === 5 || ty === 4) { // angkot, bus kota, roda tiga
    const dp = .64, h = ty === 5 ? .66 : ty === 4 ? .48 : .54, top = ty === 4 ? "#34323c" : lite(col, .28), sc = ty === 5 ? ["#3b7fd6", "#e8484a", "#2fa86a"][ci % 3] : col;
    const ys = side(h, dp);
    if (ty !== 4) { wheel(g, x0 + .3, yc + dp / 2 - .02, .13); wheel(g, x0 + L - .34, yc + dp / 2 - .02, .13); }
    else { wheel(g, x0 + .28, yc + dp / 2 - .02, .12); wheel(g, x0 + L - .22, yc + dp / 2 - .02, .11); }
    box(g, x0, yc, L, dp, h, top, sc, (ty === 4 ? .2 : .12), lw);
    if (ty === 5) { g.fillStyle = "#f4f1e8"; rr(g, x0 + .05, ys + .02, L - .1, h * .52, .06); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; for (let k = 0; k < 3; k++) { rr(g, x0 + .3 + k * L / 3.4, yc - dp / 2 - h + .14, .34, dp - .28, .05); g.fill(); } }
    const n = ty === 5 ? 6 : ty === 1 ? 3 : 1, ww = (L - (ty === 4 ? .7 : .5)) / n;
    for (let k = 0; k < n; k++) { g.fillStyle = GLASS; rr(g, x0 + .12 + k * ww, ys + .06, ww - .06, h * .36, .04); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x0 + .15 + k * ww, ys + .08, ww * .25, h * .3); }
    if (ty === 1) { g.fillStyle = "#fff"; g.fillRect(x0 + .05, ys + h * .62, L - .1, .05); g.fillStyle = dark(col, .25); g.fillRect(x0 + .2, yc - dp / 2 - h + .1, L - .6, .05); g.fillRect(x0 + .2, yc + dp / 2 - h - .14, L - .6, .05); }
    g.fillStyle = GLASS; rr(g, x0 + L - .3, yc - dp / 2 - h + .07, .2, dp - .14, .05); g.fill();
    if (ty === 4) { g.fillStyle = col; rr(g, x0 + L - .5, ys, .45, h, .14); g.fill(); person(g, x0 + L - .55, yc - .05, .8, "#4a6fd6"); }
    g.fillStyle = "#fff2a0"; rr(g, x0 + L - .1, ys + h * .55, .08, .1, .03); g.fill();
  } else if (ty === 0) { // ojek dengan pengendara condong ke depan
    wheel(g, x0 + .14, yc + .12, .12); wheel(g, x0 + L - .14, yc + .12, .12);
    box(g, x0 + .08, yc, L - .16, .26, .22, "#3a3a44", ["#d8384a", "#2a60c8", "#222"][ci % 3], .1, lw);
    box(g, x0 + .22, yc - .02, .36, .3, .38, lite(VCOL[(ci + 2) % 6], .2), VCOL[(ci + 2) % 6], .12, lw);
    g.beginPath(); g.arc(x0 + .56, yc - .56, .15, 0, TAU); fl(g, HELM[ci], lw);
    g.fillStyle = GLASS; rr(g, x0 + .6, yc - .6, .1, .1, .03); g.fill();
    g.fillStyle = "#fff2a0"; g.beginPath(); g.arc(x0 + L - .04, yc - .12, .05, 0, TAU); g.fill();
  } else if (ty === 2) { // becak: penumpang di depan, pengayuh di belakang
    wheel(g, x0 + .16, yc + .18, .14); wheel(g, x0 + L - .24, yc + .2, .13);
    box(g, x0 + .4, yc, L - .42, .6, .3, "#d8384a", "#b82a3a", .1, lw);
    g.beginPath(); g.moveTo(x0 + .42, yc + .1); g.quadraticCurveTo(x0 + .42, yc - .9, x0 + L - .1, yc - .55); g.lineTo(x0 + L - .1, yc - .2); g.lineTo(x0 + .55, yc - .2); g.closePath(); fl(g, VCOL[ci], lw);
    g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = .04; g.beginPath(); g.moveTo(x0 + .5, yc - .3); g.quadraticCurveTo(x0 + .55, yc - .75, x0 + L - .15, yc - .45); g.stroke();
    person(g, x0 + .2, yc - .02, .85, "#3a8a5a", 1);
  } else if (ty === 3 || ty === 7) { // gerobak bakso / sate
    const sate = ty === 7;
    wheel(g, x0 + L * .55, yc + .2, .16);
    box(g, x0 + .28, yc, L - .3, .5, .34, sate ? "#7a4a2a" : "#e8e2d4", sate ? "#5a3218" : "#3a8adf", .06, lw);
    if (!sate) { g.fillStyle = "rgba(210,240,255,.85)"; rr(g, x0 + .36, yc - .78, L - .46, .36, .05); g.fill(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); for (let k = 0; k < 2; k++) { g.fillStyle = "#fff"; ell(g, x0 + .52 + k * .26, yc - .5, .1, .05); g.fill(); g.fillStyle = "#c8864a"; ell(g, x0 + .52 + k * .26, yc - .54, .05, .04); g.fill(); } }
    else { g.fillStyle = "#ff8a2a"; rr(g, x0 + .36, yc - .46, L - .46, .1, .03); g.fill(); g.fillStyle = "#ffe36a"; g.beginPath(); g.arc(x0 + L - .12, yc - .9, .07, 0, TAU); g.fill(); g.fillStyle = "#553"; g.fillRect(x0 + L - .13, yc - .84, .02, .4); }
    person(g, x0 + .12, yc - .02, .85, sate ? "#e8484a" : "#f2f2f2", sate ? "#222" : 0);
  } else if (ty === 6) { // truk sayur
    const dp = .66, cabL = .72;
    wheel(g, x0 + .35, yc + dp / 2 - .02, .14); wheel(g, x0 + L * .55, yc + dp / 2 - .02, .14); wheel(g, x0 + L - .3, yc + dp / 2 - .02, .14);
    box(g, x0, yc, L - cabL + .04, dp, .36, "#c68a4e", "#9a6230", .06, lw);
    g.fillStyle = "#6a4020"; g.fillRect(x0 + .06, yc + dp / 2 - .3, L - cabL - .1, .04);
    const rn = KIT.rng(ci + 5);
    for (let k = 0; k < 9; k++) { const cx = x0 + .18 + rn() * (L - cabL - .3), cy = yc - dp / 2 - .3 + rn() * dp * .7; g.beginPath(); g.arc(cx, cy, .13, 0, TAU); fl(g, k % 3 === 2 ? "#ff8a2a" : k & 1 ? "#6fcf4a" : "#9fe06a", lw * .7); }
    box(g, x0 + L - cabL, yc, cabL, dp, .62, lite(col, .25), col, .12, lw);
    g.fillStyle = GLASS; rr(g, x0 + L - .28, yc - dp / 2 - .55, .2, dp - .14, .05); g.fill();
    rr(g, x0 + L - cabL + .12, side(.62, dp) + .06, .38, .2, .04); g.fill();
  }
  s = { cv, w: W, h: H }; VSPR.set(key, s); return s;
}
// pelampung sungai: 0 kayu, 1 getek bambu, 2 perahu, 3 eceng gondok
function floatSprite(fk, len, b) {
  const key = 1000 + fk * 100 + round(len * 10) + b * 10000; let s = VSPR.get(key); if (s) return s;
  const u = C, W = (len + .2) * u, H = 1.2 * u, cv = mk(W * dpr, H * dpr), g = cv.getContext("2d"), L = len, x0 = .1, yc = .7, lw = .035;
  g.scale(dpr * u, dpr * u); g.lineJoin = "round";
  g.fillStyle = "rgba(0,40,60,.22)"; rr(g, x0 + .04, yc - .18, L, .52, .2); g.fill();
  if (fk === 0) {
    rr(g, x0, yc - .33, L, .56, .26); fl(g, "#9a5e30", lw);
    rr(g, x0 + .06, yc - .33, L - .12, .26, .12); g.fillStyle = "#c07e4a"; g.fill();
    g.strokeStyle = "#7a4520"; g.lineWidth = .03; for (let k = 1; k < len * 2; k++) { g.beginPath(); g.moveTo(x0 + k * .5, yc - .22 + (k & 1) * .1); g.lineTo(x0 + k * .5 + .25, yc - .22 + (k & 1) * .1); g.stroke(); }
    ell(g, x0 + L - .14, yc - .05, .13, .26); fl(g, "#e8b882", lw); g.strokeStyle = "#b07a44"; g.lineWidth = .02; ell(g, x0 + L - .14, yc - .05, .06, .13); g.stroke();
  } else if (fk === 1) {
    for (let k = 0; k < 5; k++) { rr(g, x0, yc - .36 + k * .13, L, .13, .065); fl(g, k & 1 ? "#cdbb52" : "#e2d26a", lw * .8); }
    g.fillStyle = "#6a4a24"; for (const f of [.15, .85]) g.fillRect(x0 + L * f - .04, yc - .38, .08, .68);
  } else if (fk === 2) {
    g.beginPath(); g.moveTo(x0, yc - .3); g.quadraticCurveTo(x0 + L / 2, yc - .42, x0 + L, yc - .3); g.quadraticCurveTo(x0 + L - .1, yc + .3, x0 + L / 2, yc + .3); g.quadraticCurveTo(x0 + .1, yc + .3, x0, yc - .3); g.closePath(); fl(g, ["#e8484a", "#2f7fd6", "#3aa860"][b % 3], lw);
    g.fillStyle = "#fff"; g.fillRect(x0 + .2, yc + .02, L - .4, .07);
    ell(g, x0 + L / 2, yc - .22, L / 2 - .2, .13); g.fillStyle = "#9a6a3a"; g.fill();
  } else {
    const rn = KIT.rng(round(len * 100));
    for (let k = 0; k < len * 3; k++) { const cx = x0 + .22 + (k / (len * 3)) * (L - .4), cy = yc - .08 + (rn() - .5) * .3; ell(g, cx, cy, .24, .2); fl(g, k & 1 ? "#4fae3a" : "#62c24a", lw * .7); }
    for (let k = 0; k < 2; k++) { const cx = x0 + L * (.3 + k * .4), cy = yc - .2; g.fillStyle = "#c88ae8"; for (let p = 0; p < 5; p++) { ell(g, cx + cos(p * 1.26) * .07, cy + sin(p * 1.26) * .07, .06, .06); g.fill(); } g.fillStyle = "#ffe36a"; ell(g, cx, cy, .04, .04); g.fill(); }
  }
  s = { cv, w: W, h: H }; VSPR.set(key, s); return s;
}

/* ---------- rintangan dan hiasan ---------- */
// 1 pohon, 2 pot bunga, 3 gerobak warung, 4 motor parkir, 5 batu, 6 kelapa, 7 orang-orangan sawah, 8 jerami, 9 lampu jalan, 10 tiang gapura, 11 semak, 12 rumah
function prop(g, ty, cx, yb, u, b, h) {
  g.save(); g.translate(cx, yb); g.scale(u, u); cx = 0; yb = 0;
  const lw = .04, yc = -.5;
  g.lineJoin = "round";
  if (ty !== 12) shadow(g, cx - .36, yc - .1, .8, .42);
  if (ty === 1) {
    box(g, cx - .08, yc, .16, .14, .4, "#9a6a3a", "#7a4a24", .04, lw);
    const gc = b === 4 ? ["#2e6a44", "#3d8055"] : b === 3 ? ["#4f9a2e", "#6cc040"] : ["#3f9a3a", "#5cc04a"];
    for (const [dx, dy, r, k] of [[0, -.62, .36, 0], [-.18, -.78, .25, 1], [.16, -.86, .22, 1], [0, -1.0, .2, 1]]) { g.beginPath(); g.arc(cx + dx, yc + dy, r, 0, TAU); fl(g, gc[k], lw); }
    if (b === 0 && h < .4) { g.fillStyle = "#ffc21a"; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx + (k - 1) * .16, yc - (.6 + (k & 1) * .15), .05, 0, TAU); g.fill(); } }
  } else if (ty === 2) {
    box(g, cx - .2, yc, .4, .36, .26, "#e07a4a", "#b8552e", .08, lw);
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx + cos(k * 1.3) * .14, yc - .45 + sin(k * 1.3) * .08, .12, 0, TAU); fl(g, k & 1 ? "#4fae3a" : "#62c84a", lw * .7); }
    g.fillStyle = ["#ff5c93", "#ffd23a", "#fff"][(h * 3) | 0]; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx + (k - 1) * .12, yc - .55 - (k & 1) * .06, .05, 0, TAU); g.fill(); }
  } else if (ty === 3) {
    wheel(g, cx + .25, yc + .2, .1);
    box(g, cx - .38, yc, .76, .5, .34, "#e8c890", "#b88a52", .05, lw);
    g.fillStyle = "#6a4a2a"; g.fillRect(cx - .34, yc - .75, .04, .5); g.fillRect(cx + .3, yc - .75, .04, .5);
    for (let k = 0; k < 5; k++) { g.fillStyle = k & 1 ? "#fff" : b === 4 ? "#ffb21a" : "#e8384f"; g.fillRect(cx - .42 + k * .168, yc - .95, .17, .26); }
    g.lineWidth = lw; g.strokeStyle = OL; g.strokeRect(cx - .42, yc - .95, .84, .26);
    if (b === 4) { g.fillStyle = "rgba(255,220,120,.35)"; g.beginPath(); g.arc(cx, yc - .4, .6, 0, TAU); g.fill(); }
  } else if (ty === 4) {
    wheel(g, cx - .28, yc + .14, .12); wheel(g, cx + .28, yc + .14, .12);
    box(g, cx - .32, yc, .64, .26, .26, "#3a3a44", VCOL[(h * 6) | 0], .1, lw);
    g.beginPath(); g.arc(cx - .05, yc - .38, .12, 0, TAU); fl(g, HELM[(((h * 6) | 0) + 2) % 6], lw);
  } else if (ty === 5) {
    for (const [dx, dy, r] of [[-.12, -.12, .26], [.16, -.08, .2], [.02, -.3, .18]]) { ell(g, cx + dx, yc + dy, r * 1.1, r); fl(g, "#a8a8b4", lw); }
    g.fillStyle = "rgba(255,255,255,.35)"; ell(g, cx - .16, yc - .22, .08, .05); g.fill();
  } else if (ty === 6) {
    g.strokeStyle = OL; g.lineWidth = .16; g.beginPath(); g.moveTo(cx, yc); g.quadraticCurveTo(cx + .18, yc - .5, cx + .05, yc - 1.05); g.stroke();
    g.strokeStyle = "#a07a4a"; g.lineWidth = .1; g.stroke();
    for (let k = 0; k < 6; k++) { const a = -PI / 2 + (k - 2.5) * .55; g.beginPath(); g.moveTo(cx + .05, yc - 1.05); g.quadraticCurveTo(cx + .05 + cos(a) * .3, yc - 1.25 + sin(a) * .1, cx + .05 + cos(a) * .55, yc - .95 + sin(a) * .25); g.lineWidth = .12; g.strokeStyle = OL; g.stroke(); g.lineWidth = .07; g.strokeStyle = "#4fae3a"; g.stroke(); }
    g.fillStyle = "#7a5a2a"; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx + (k - 1) * .07, yc - .98, .06, 0, TAU); g.fill(); }
  } else if (ty === 7) {
    g.fillStyle = "#7a5a34"; g.fillRect(cx - .03, yc - .8, .06, .82); g.fillRect(cx - .36, yc - .56, .72, .06);
    box(g, cx - .18, yc - .3, .36, .2, .3, "#e8484a", "#b8303a", .05, lw);
    g.beginPath(); g.arc(cx, yc - .78, .12, 0, TAU); fl(g, "#f2e2b0", lw);
    g.beginPath(); g.moveTo(cx - .3, yc - .84); g.lineTo(cx, yc - 1.06); g.lineTo(cx + .3, yc - .84); g.closePath(); fl(g, "#e8c25a", lw);
  } else if (ty === 8) {
    g.beginPath(); g.moveTo(cx - .4, yc + .1); g.quadraticCurveTo(cx - .38, yc - .7, cx, yc - .72); g.quadraticCurveTo(cx + .38, yc - .7, cx + .4, yc + .1); g.closePath(); fl(g, "#f0c84a", lw);
    g.strokeStyle = "#c8962a"; g.lineWidth = .025; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(cx - .3 + k * .15, yc); g.lineTo(cx - .2 + k * .1, yc - .5); g.stroke(); }
  } else if (ty === 9) {
    if (b === 4 || B_NIGHT) { const gr = g.createRadialGradient(cx, yc - 1.05, .05, cx, yc - 1.05, .8); gr.addColorStop(0, "rgba(255,230,140,.6)"); gr.addColorStop(1, "rgba(255,230,140,0)"); g.fillStyle = gr; g.fillRect(cx - 1, yc - 1.9, 2, 1.8); }
    box(g, cx - .12, yc, .24, .2, .12, "#6a6a78", "#4a4a58", .04, lw);
    g.fillStyle = "#4a4a58"; g.fillRect(cx - .035, yc - 1.05, .07, .95);
    rr(g, cx - .14, yc - 1.18, .28, .16, .06); fl(g, "#ffe36a", lw);
  } else if (ty === 10) {
    for (let k = 0; k < 4; k++) box(g, cx - .2, yc - k * .26, .4, .36, .26, k & 1 ? "#ffffff" : "#ef4a5a", k & 1 ? "#d8d8d8" : "#c02a3a", .04, lw);
    g.beginPath(); g.moveTo(cx - .24, yc - 1.22); g.lineTo(cx, yc - 1.45); g.lineTo(cx + .24, yc - 1.22); g.closePath(); fl(g, "#ffd23a", lw);
  } else if (ty === 11) {
    for (const [dx, dy, r] of [[-.28, -.25, .3], [.28, -.25, .3], [0, -.45, .32]]) { g.beginPath(); g.arc(cx + dx, yc + dy, r, 0, TAU); fl(g, "#3a8a3a", lw); }
  } else if (ty === 12) {
    const roof = ["#c8502e", "#b8462a", "#d8643a"][(h * 3) | 0], wall = ["#f2e2c0", "#e8f0f0", "#f8d8b8"][(h * 5 | 0) % 3];
    box(g, cx - .48, yc + .1, .96, .7, .5, wall, dark(wall, .12), .03, lw);
    g.fillStyle = "#6a8ab0"; g.fillRect(cx - .3, yc - .05, .2, .18); g.fillStyle = "#8a5a34"; g.fillRect(cx + .1, yc - .1, .18, .3);
    g.beginPath(); g.moveTo(cx - .56, yc - .42); g.lineTo(cx - .36, yc - 1.02); g.lineTo(cx + .36, yc - 1.02); g.lineTo(cx + .56, yc - .42); g.closePath(); fl(g, roof, lw);
    g.strokeStyle = "rgba(90,20,10,.4)"; g.lineWidth = .025; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(cx - .56 + k * .05, yc - .42 - k * .15); g.lineTo(cx + .56 - k * .05, yc - .42 - k * .15); g.stroke(); }
  }
  g.restore();
}
let B_NIGHT = 0;
// ikan asin: token mata uang kostum
function drawFish(g, x, y, u, gold, t) {
  g.save(); g.translate(x, y); g.scale(u, u);
  g.fillStyle = "rgba(0,0,0,.18)"; ell(g, 0, .2, .2, .07); g.fill();
  g.translate(0, sin(t * 4 + x) * .05 - .1); g.rotate(sin(t * 2.4 + x) * .15);
  if (gold) { g.fillStyle = "rgba(255,230,120,.45)"; g.beginPath(); g.arc(0, 0, .4 + sin(t * 6) * .04, 0, TAU); g.fill(); }
  g.beginPath(); g.moveTo(-.3, 0); g.quadraticCurveTo(-.05, -.2, .18, -.02); g.lineTo(.32, -.14); g.lineTo(.28, .02); g.lineTo(.32, .16); g.lineTo(.18, .04); g.quadraticCurveTo(-.05, .2, -.3, 0); g.closePath();
  fl(g, gold ? "#ffd23a" : "#e8c27a", .04);
  g.strokeStyle = gold ? "#e89a00" : "#b58a44"; g.lineWidth = .03; for (const k of [-.05, .05]) { g.beginPath(); g.moveTo(k, -.08); g.lineTo(k, .08); g.stroke(); }
  g.fillStyle = INK; g.beginPath(); g.arc(-.18, -.03, .03, 0, TAU); g.fill();
  g.restore();
}
// elang bondol: kepala putih, badan cokelat kemerahan
function drawEagle(g, x, y, u, flap, s) {
  g.save(); g.translate(x, y); g.scale((s || 1) * u, (s || 1) * u); g.lineJoin = "round";
  const f = sin(flap) * .5;
  for (const e of [-1, 1]) {
    g.beginPath(); g.moveTo(e * .15, -.05); g.quadraticCurveTo(e * .7, -(.4 + f * .5), e * 1.1, -(.1 + f * .6)); g.lineTo(e * .9, .05); g.lineTo(e * .7, .02); g.lineTo(e * .5, .12); g.quadraticCurveTo(e * .3, .12, e * .12, .12); g.closePath(); fl(g, "#b0582a", .05);
    g.fillStyle = "#6a2e14"; g.beginPath(); g.moveTo(e * .95, -(.08 + f * .6)); g.lineTo(e * 1.1, -(.1 + f * .6)); g.lineTo(e * .9, .05); g.closePath(); g.fill();
  }
  g.beginPath(); g.moveTo(-.12, .2); g.lineTo(0, .5); g.lineTo(.12, .2); g.closePath(); fl(g, "#9a4a22", .04);
  ell(g, 0, .08, .2, .26); fl(g, "#b8602e", .05);
  g.beginPath(); g.arc(0, -.22, .17, 0, TAU); fl(g, "#fbf6ee", .05);
  g.beginPath(); g.moveTo(-.06, -.12); g.quadraticCurveTo(0, -.02, .07, -.12); g.lineTo(0, -.18); g.closePath(); fl(g, "#ffc21a", .03);
  g.fillStyle = INK; for (const e of [-1, 1]) { g.beginPath(); g.arc(e * .07, -.25, .035, 0, TAU); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = .03; g.beginPath(); g.moveTo(-.12, -.32); g.lineTo(-.03, -.29); g.moveTo(.12, -.32); g.lineTo(.03, -.29); g.stroke();
  g.restore();
}
function drawTrain(g, x0, x1, yb, u, dir) { // kereta komuter umum: badan krem, garis toska
  const yc = yb - u * .5, dp = u * .74, h = u * .72, car = TLEN / 4 * u;
  shadow(g, x0, yc - u * .1, x1 - x0, u * .5);
  for (let k = 0; k < 4; k++) {
    const cx = x0 + k * car, front = dir > 0 ? k === 3 : k === 0;
    box(g, cx + u * .04, yc, car - u * .08, dp, h, "#dfe4ea", "#f4f0e6", u * (front ? .3 : .1), u * .045);
    const ys = yc + dp / 2 - h;
    g.fillStyle = "#1fa8a0"; g.fillRect(cx + u * .08, ys + h * .62, car - u * .16, u * .1);
    g.fillStyle = GLASS; for (let w = 0; w < 5; w++) { rr(g, cx + u * .3 + w * (car - u * .6) / 5, ys + u * .1, (car - u * .6) / 5 - u * .12, h * .34, u * .05); g.fill(); }
    g.fillStyle = "#9aa4b0"; g.fillRect(cx + u * .3, yc - dp / 2 - h + u * .28, car - u * .6, u * .08);
    if (front) { g.fillStyle = GLASS; rr(g, dir > 0 ? cx + car - u * .5 : cx + u * .18, yc - dp / 2 - h + u * .08, u * .32, dp - u * .16, u * .08); g.fill(); g.fillStyle = "#fff6a0"; g.beginPath(); g.arc(dir > 0 ? cx + car - u * .1 : cx + u * .1, ys + h * .4, u * .07, 0, TAU); g.fill(); }
  }
}

