/* Son Kalkan: Robot İstilası — site etkileşimleri */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOUCH = matchMedia("(hover: none)").matches;
const D = window.SK;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const fmt = (n, d = 0) => n.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
const RAR = { start: ["Başlangıç", "#00dff5"], normal: ["Normal", "#a8c5d6"], nadir: ["Nadir", "#2f9bff"], epik: ["Epik", "#c060ff"], efsanevi: ["Efsanevi", "#ffb000"] };
const ADS = { normal: 10, nadir: 15, epik: 25, efsanevi: 40 };

/* ================= ses (WebAudio sentezi) ================= */
const Sfx = (() => {
  let ctx, master, noiseBuf, on = false, last = {};
  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const ok = (k, gap) => {
    if (!on || !ctx) return false;
    const t = performance.now();
    if (last[k] && t - last[k] < gap) return false;
    last[k] = t; return true;
  };
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(type, f0, f1, dur, vol, dest = master) {
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, .005, vol, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol, f0, f1, type = "lowpass") {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, .004, vol, dur); s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + .05);
  }
  return {
    init, get on() { return on; },
    set(v) { on = v; if (v) { init(); ctx && ctx.resume(); } },
    laser(f = 1200, k = "laser") { if (!ok(k, 45)) return; tone("sawtooth", f, f / 5, .14, .12); tone("square", f * 1.5, f / 3, .08, .04); },
    enemy() { if (!ok("enemy", 90)) return; tone("square", 520, 180, .18, .05); },
    ping() { if (!ok("ping", 40)) return; tone("sine", 1600, 2400, .12, .14); tone("triangle", 800, 1200, .18, .06); },
    boom(v = .5) { if (!ok("boom", 60)) return; noise(.6, v, 1800, 60); tone("sine", 120, 40, .4, v * .6); },
    emp() { if (!ok("emp", 300)) return; tone("sine", 220, 30, 1.2, .5); noise(1, .35, 6000, 200, "bandpass"); tone("sawtooth", 60, 2000, .35, .08); },
    blip(f = 900) { if (!ok("blip" + f, 30)) return; tone("square", f, f, .05, .05); },
    hit() { if (!ok("hit", 120)) return; noise(.25, .4, 900, 200); tone("sawtooth", 160, 60, .25, .2); },
    shot(kind) {
      const m = { energy_rifle: 1300, pistol: 1700, plasma: 500, sniper: 2600, heavy: 300, gatling: 1500 };
      if (kind === "plasma") { if (ok("plasma", 60)) { noise(.25, .35, 3000, 300); tone("sawtooth", 500, 90, .2, .1); } return; }
      if (kind === "heavy") { if (ok("heavy", 80)) { tone("sine", 300, 60, .35, .35); noise(.3, .2, 2000, 200); } return; }
      if (kind === "sniper") { if (ok("sniper", 80)) { tone("sawtooth", 2600, 200, .4, .16); noise(.2, .25, 8000, 800, "highpass"); } return; }
      this.laser(m[kind] || 1200, "w" + kind);
    }
  };
})();
const soundBtn = $("#sound-btn");
function setSound(v) {
  Sfx.set(v);
  soundBtn.setAttribute("aria-pressed", v);
  soundBtn.setAttribute("aria-label", v ? "Sesi kapat" : "Sesi aç");
  $(".wave", soundBtn).style.opacity = v ? 1 : .2;
  try { localStorage.setItem("sk-sound", v ? "1" : "0"); } catch (e) {}
}
soundBtn.addEventListener("click", () => setSound(!Sfx.on));

/* ================= açılış ================= */
const gate = $("#gate");
(function boot() {
  const lines = [
    ["14 Mart 2099, 03:12", ""],
    ["NEXUS sinyali algılandı", "bad"],
    ["İstanbul savunma ağı: çevrimdışı", "bad"],
    ["Son Kalkan protokolü yükleniyor", ""],
    ["ARAS çevrimiçi. Kalkan %100", "ok"],
  ];
  const log = $("#gate-log");
  let i = 0;
  const step = () => {
    if (i < lines.length) {
      const p = document.createElement("div");
      p.textContent = "› " + lines[i][0]; if (lines[i][1]) p.className = lines[i][1];
      log.appendChild(p); i++;
      setTimeout(step, RM ? 60 : 380);
    } else $("#gate-choice").classList.add("on");
  };
  step();
  let saved = null; try { saved = localStorage.getItem("sk-sound"); } catch (e) {}
  $$("#gate-choice button").forEach(b => b.addEventListener("click", () => {
    const v = b.dataset.sound === "1";
    setSound(v);
    if (v) { Sfx.ping(); setTimeout(() => Sfx.laser(900), 120); }
    gate.classList.add("gone"); document.body.classList.remove("locked");
    startHeroVideo();
    setTimeout(() => gate.remove(), 900);
  }));
  if (saved === "1") $("#gate-choice [data-sound='1']").focus();
  else $("#gate-choice [data-sound='0']").focus();
})();

/* ================= nav + enerji çubuğu ================= */
const nav = $("#nav"), energy = $("#energy");
function onScrollUI() {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  nav.classList.toggle("solid", y > 40);
  energy.style.width = (h > 0 ? y / h * 100 : 0) + "%";
}
addEventListener("scroll", onScrollUI, { passive: true });
onScrollUI();

/* ================= imleç (nişangah) ================= */
const reticle = $("#reticle");
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener("pointermove", e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  reticle.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
}, { passive: true });
$$("#arena, #range").forEach(el => {
  el.addEventListener("pointerenter", () => reticle.classList.add("on"));
  el.addEventListener("pointerleave", () => reticle.classList.remove("on"));
});

/* ================= yardımcı: görünürlük ================= */
function watch(el, cb, margin = "0px") {
  const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting, e)), { rootMargin: margin });
  io.observe(el); return io;
}
function fitCanvas(c) {
  const dpr = Math.min(devicePixelRatio || 1, 2), r = c.getBoundingClientRect();
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: r.width, h: r.height, x };
}

/* ================= hero: kalkan oyunu ================= */
const heroVid = $("#hero-video");
function startHeroVideo() {
  if (heroVid.src) return;
  const small = innerWidth < 760 || (navigator.connection && navigator.connection.saveData);
  heroVid.src = small ? heroVid.dataset.srcSm : heroVid.dataset.src;
  if (!RM) heroVid.play().catch(() => {});
}
const Battle = (() => {
  const c = $("#battle"), hero = $("#top");
  let W, H, x, run = false, raf, t0 = performance.now();
  const shield = { x: 0, y: 0, tx: 0, ty: 0, r: 64, glow: 0 };
  let drones = [], bolts = [], parts = [], beams = [], rings = [];
  let blocked = 0, kills = 0, spawnT = 0, hinted = false;
  const hb = $("#hud-block"), hk = $("#hud-kill"), hint = $("#hint");
  if (TOUCH) hint.textContent = "Ekrana dokun: kalkan oraya gider ve ateş eder.";
  function size() { ({ w: W, h: H, x } = fitCanvas(c)); shield.r = W < 640 ? 52 : 66; if (!shield.x) { shield.x = shield.tx = W * .62; shield.y = shield.ty = H * .55; } }
  function setTarget(e) {
    const r = c.getBoundingClientRect();
    shield.tx = e.clientX - r.left; shield.ty = e.clientY - r.top;
    if (!hinted) { hinted = true; setTimeout(() => hint.classList.add("off"), 2500); }
  }
  hero.addEventListener("pointermove", setTarget);
  hero.addEventListener("pointerdown", e => {
    if (e.target.closest("a,button")) return;
    setTarget(e); fire(shield.tx, shield.ty);
  });
  function spawnDrone() {
    const side = Math.random() < .5 ? -1 : 1;
    drones.push({ x: side < 0 ? -40 : W + 40, y: rnd(H * .08, H * .38), vx: -side * rnd(40, 90), ph: rnd(0, 6), cd: rnd(.6, 1.6), hp: 1, r: W < 640 ? 13 : 17 });
  }
  function fire(tx, ty) {
    const sx = W * .5, sy = H + 10;
    beams.push({ sx, sy, tx, ty, life: .18 });
    Sfx.laser(1400, "player");
    for (const d of drones) {
      if (Math.hypot(d.x - tx, d.y - ty) < d.r + 22) { kill(d); }
    }
  }
  function kill(d) {
    if (d.dead) return;
    d.dead = true; kills++; hk.textContent = kills;
    boom(d.x, d.y, "#ff1f3a", 26);
    Sfx.boom(.35);
  }
  function boom(px, py, col, n) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(60, 340); parts.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.3, .8), col }); }
    rings.push({ x: px, y: py, r: 4, life: .5, col });
  }
  function emp(px, py) {
    rings.push({ x: px, y: py, r: 10, life: 1, col: "#00dff5", big: true });
    drones.forEach(d => { d.stun = 2.5; });
    bolts.forEach(b => { b.dead = true; boom(b.x, b.y, "#00dff5", 3); });
    setTimeout(() => drones.forEach(d => kill(d)), 350);
  }
  function step(dt) {
    shield.x += (shield.tx - shield.x) * Math.min(1, dt * 14);
    shield.y += (shield.ty - shield.y) * Math.min(1, dt * 14);
    shield.glow = Math.max(0, shield.glow - dt * 3);
    spawnT -= dt;
    const maxD = W < 640 ? 4 : 7;
    if (spawnT <= 0 && drones.length < maxD) { spawnDrone(); spawnT = rnd(.5, 1.4); }
    for (const d of drones) {
      if (d.stun > 0) { d.stun -= dt; d.y += 30 * dt; continue; }
      d.x += d.vx * dt; d.ph += dt * 2; d.y += Math.sin(d.ph) * 18 * dt;
      d.cd -= dt;
      if (d.cd <= 0 && d.x > 0 && d.x < W) {
        d.cd = rnd(.9, 2.2);
        const aimX = Math.random() < .55 ? shield.x + rnd(-80, 80) : rnd(W * .1, W * .9);
        const aimY = Math.random() < .55 ? shield.y + rnd(-60, 60) : H;
        const a = Math.atan2(aimY - d.y, aimX - d.x), s = rnd(380, 520);
        bolts.push({ x: d.x, y: d.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, own: false, life: 4 });
        Sfx.enemy();
      }
      if (d.x < -80 || d.x > W + 80) d.dead = true;
    }
    for (const b of bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (!b.own) {
        const dx = b.x - shield.x, dy = b.y - shield.y, dist = Math.hypot(dx, dy);
        if (dist < shield.r && dist > shield.r - 30) {
          const nx = dx / dist, ny = dy / dist, dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; b.vx *= 1.25; b.vy *= 1.25; b.own = true;
            b.x = shield.x + nx * (shield.r + 2); b.y = shield.y + ny * (shield.r + 2);
            blocked++; hb.textContent = blocked; shield.glow = 1;
            boom(b.x, b.y, "#00dff5", 8); Sfx.ping();
          }
        }
      } else {
        for (const d of drones) if (!d.dead && Math.hypot(d.x - b.x, d.y - b.y) < d.r + 6) { kill(d); b.dead = true; }
      }
      if (b.y > H + 20 || b.y < -40 || b.x < -40 || b.x > W + 40 || b.life <= 0) {
        if (!b.own && b.y > H - 10) boom(b.x, H - 4, "#ff1f3a", 5);
        b.dead = true;
      }
    }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .94; p.vy = p.vy * .94 + 200 * dt; p.life -= dt; }
    for (const r of rings) { r.r += (r.big ? 1400 : 160) * dt; r.life -= dt * (r.big ? 1.1 : 2); }
    beams.forEach(bm => bm.life -= dt);
    drones = drones.filter(d => !d.dead); bolts = bolts.filter(b => !b.dead); parts = parts.filter(p => p.life > 0);
    rings = rings.filter(r => r.life > 0); beams = beams.filter(b => b.life > 0);
  }
  function draw(t) {
    x.clearRect(0, 0, W, H);
    x.globalCompositeOperation = "lighter";
    for (const d of drones) {
      x.save(); x.translate(d.x, d.y);
      x.fillStyle = "rgba(20,24,32,.95)"; x.strokeStyle = d.stun > 0 ? "#00dff5" : "rgba(255,31,58,.7)"; x.lineWidth = 2;
      x.beginPath(); x.arc(0, 0, d.r, 0, 6.28); x.fill(); x.stroke();
      x.strokeStyle = "rgba(168,197,214,.5)"; x.beginPath(); x.moveTo(-d.r - 9, -3); x.lineTo(d.r + 9, -3); x.stroke();
      const eg = x.createRadialGradient(0, 0, 0, 0, 0, d.r * 1.6);
      const ec = d.stun > 0 ? "0,223,245" : "255,31,58";
      eg.addColorStop(0, `rgba(${ec},1)`); eg.addColorStop(.25, `rgba(${ec},.7)`); eg.addColorStop(1, `rgba(${ec},0)`);
      x.fillStyle = eg; x.beginPath(); x.arc(0, 0, d.r * 1.6, 0, 6.28); x.fill();
      if (d.stun <= 0) { // projektör
        const sg = x.createLinearGradient(0, 0, 0, 200);
        sg.addColorStop(0, "rgba(255,40,60,.14)"); sg.addColorStop(1, "rgba(255,40,60,0)");
        x.fillStyle = sg; x.beginPath(); x.moveTo(-4, 4); x.lineTo(-60 + Math.sin(d.ph) * 40, 200); x.lineTo(60 + Math.sin(d.ph) * 40, 200); x.lineTo(4, 4); x.fill();
      }
      x.restore();
    }
    for (const b of bolts) {
      const col = b.own ? "0,223,245" : "255,31,58", sp = Math.hypot(b.vx, b.vy), L = 26;
      x.strokeStyle = `rgba(${col},.95)`; x.lineWidth = 3; x.lineCap = "round";
      x.shadowColor = `rgb(${col})`; x.shadowBlur = 14;
      x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx / sp * L, b.y - b.vy / sp * L); x.stroke();
      x.shadowBlur = 0;
    }
    for (const bm of beams) {
      const a = bm.life / .18;
      x.strokeStyle = `rgba(0,223,245,${a})`; x.lineWidth = 6 * a + 1; x.shadowColor = "#00dff5"; x.shadowBlur = 20;
      x.beginPath(); x.moveTo(bm.sx, bm.sy); x.lineTo(bm.tx, bm.ty); x.stroke();
      x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 2; x.stroke(); x.shadowBlur = 0;
    }
    for (const p of parts) { x.fillStyle = p.col; x.globalAlpha = clamp(p.life * 2, 0, 1); x.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    x.globalAlpha = 1;
    for (const r of rings) { x.strokeStyle = r.col; x.globalAlpha = clamp(r.life, 0, 1); x.lineWidth = r.big ? 6 : 2; x.beginPath(); x.arc(r.x, r.y, r.r, 0, 6.28); x.stroke(); }
    x.globalAlpha = 1;
    // kalkan: altıgen petek baloncuk
    const { x: sx, y: sy, r } = shield, g = shield.glow;
    const grd = x.createRadialGradient(sx, sy, r * .2, sx, sy, r);
    grd.addColorStop(0, `rgba(0,223,245,${.03 + g * .08})`); grd.addColorStop(.85, `rgba(0,223,245,${.14 + g * .25})`); grd.addColorStop(1, `rgba(127,246,255,${.5 + g * .5})`);
    x.fillStyle = grd; x.beginPath(); x.arc(sx, sy, r, 0, 6.28); x.fill();
    x.save(); x.beginPath(); x.arc(sx, sy, r, 0, 6.28); x.clip();
    x.strokeStyle = `rgba(127,246,255,${.18 + g * .4})`; x.lineWidth = 1;
    const hs = 12, rot = t / 4000;
    for (let yy = -r; yy <= r; yy += hs * 1.5) for (let xx = -r; xx <= r; xx += hs * 1.732) {
      const ox = ((Math.round(yy / (hs * 1.5)) & 1) ? hs * .866 : 0) + Math.sin(rot) * 4;
      hex(sx + xx + ox, sy + yy, hs * .58);
    }
    x.restore();
    x.strokeStyle = `rgba(160,250,255,${.7 + g * .3})`; x.lineWidth = 2 + g * 3; x.shadowColor = "#00dff5"; x.shadowBlur = 18 + g * 20;
    x.beginPath(); x.arc(sx, sy, r, 0, 6.28); x.stroke(); x.shadowBlur = 0;
    x.fillStyle = "#fff"; x.fillRect(sx - 1, sy - 8, 2, 16); x.fillRect(sx - 8, sy - 1, 16, 2);
    x.globalCompositeOperation = "source-over";
  }
  function hex(cx, cy, s) {
    x.beginPath();
    for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; x[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * s, cy + Math.sin(a) * s); }
    x.closePath(); x.stroke();
  }
  function loop(t) {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    step(dt); draw(t);
    if (run) raf = requestAnimationFrame(loop);
  }
  function setRun(v) {
    if (v === run) return; run = v;
    if (v) { t0 = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
  }
  size(); addEventListener("resize", size);
  watch(hero, v => setRun(v && !document.hidden));
  document.addEventListener("visibilitychange", () => setRun(!document.hidden && hero.getBoundingClientRect().bottom > 0));
  return { emp(px, py) { const r = c.getBoundingClientRect(); emp(px - r.left, py - r.top); } };
})();

/* ================= EMP ================= */
const empBtn = $("#emp-btn"), flash = $("#flash");
let empReady = true;
function triggerEMP(px = mouse.x, py = mouse.y) {
  if (!empReady) return;
  empReady = false;
  Sfx.emp();
  flash.style.setProperty("--x", px + "px"); flash.style.setProperty("--y", py + "px");
  flash.className = "flash"; void flash.offsetWidth; flash.className = "flash emp";
  document.body.classList.add("stunned"); setTimeout(() => document.body.classList.remove("stunned"), 1400);
  Battle.emp(px, py); Titan.stun();
  let n = 6; empBtn.classList.add("charging"); empBtn.textContent = "EMP " + n;
  const iv = setInterval(() => {
    n--; empBtn.textContent = "EMP " + n;
    if (n <= 0) { clearInterval(iv); empReady = true; empBtn.classList.remove("charging"); empBtn.textContent = "EMP"; Sfx.blip(1200); }
  }, 1000);
}
empBtn.addEventListener("click", e => { const r = empBtn.getBoundingClientRect(); triggerEMP(e.detail ? mouse.x : r.left + r.width / 2, e.detail ? mouse.y : r.top + r.height / 2); });
addEventListener("keydown", e => {
  if ((e.key === "e" || e.key === "E") && !e.target.closest("input,textarea") && !e.ctrlKey && !e.metaKey) triggerEMP();
});

/* ================= hikâye ================= */
(function story() {
  const sec = $("#hikaye"), lines = $$(".story-line"), bgs = $$(".story-bg");
  let cur = -1;
  function upd() {
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight), 0, .999);
    const i = r.top > innerHeight * .2 ? -1 : Math.floor(p * lines.length);
    if (i === cur) return; cur = i;
    lines.forEach((l, k) => l.classList.toggle("on", k === i));
    bgs.forEach((b, k) => b.classList.toggle("on", k === i));
    if (i >= 0) Sfx.blip(500 + i * 120);
  }
  addEventListener("scroll", upd, { passive: true }); upd();
})();

/* ================= fragman ================= */
(function film() {
  const v = $("#film"), frame = $("#film-frame"), sBtn = $("#film-sound"), pBtn = $("#film-play");
  let userPaused = false;
  watch(frame, vis => {
    if (vis && !v.src) v.src = v.dataset.src;
    if (vis && !userPaused && !RM) v.play().catch(() => {});
    if (!vis) v.pause();
  }, "200px");
  sBtn.addEventListener("click", () => {
    v.muted = !v.muted; sBtn.textContent = v.muted ? "Sesi aç" : "Sesi kapat";
    if (!v.muted) { v.currentTime = 0; v.play(); userPaused = false; pBtn.textContent = "Durdur"; }
  });
  pBtn.addEventListener("click", () => {
    if (v.paused) { v.play(); userPaused = false; pBtn.textContent = "Durdur"; }
    else { v.pause(); userPaused = true; pBtn.textContent = "Oynat"; }
  });
  if (!RM) addEventListener("scroll", () => {
    const r = frame.getBoundingClientRect(), p = clamp(1 - (r.top - innerHeight * .15) / innerHeight, 0, 1);
    frame.style.transform = `scale(${.82 + p * .18})`;
  }, { passive: true });
})();

/* ================= harita ================= */
(function map() {
  const c = $("#map"), panel = $("#region"), R = D.regions;
  const COLS = 160, ROWS = D.mask.length;
  const land = D.mask.map(h => [...h].map(ch => parseInt(ch, 16).toString(2).padStart(4, "0")).join(""));
  let W, H, x, sel = 0, hover = -1, prog = 0, run = false, raf, t0;
  const P = (lon, lat) => [(lon + 180) / 360 * W, (80 - lat) / 160 * H];
  const TYPES = ["Sızma", "Sabotaj", "Kurtarma", "Titan savaşı"];
  function size() { const r = c.getBoundingClientRect(); ({ w: W, h: H, x } = fitCanvas(c)); }
  function draw(t) {
    x.clearRect(0, 0, W, H);
    const cw = W / COLS, ch = H / ROWS, dr = Math.max(1, Math.min(cw, ch) * .32);
    const reached = Math.floor(prog);
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      if (land[j][i] !== "1") continue;
      const px = (i + .5) * cw, py = (j + .5) * ch;
      // NEXUS kızıllığı: sefer ilerledikçe kırmızı geri çekilir
      let red = 0;
      for (let k = Math.max(reached + 1, 0); k < R.length; k++) {
        const [rx, ry] = P(R[k].lon, R[k].lat), d = Math.hypot(px - rx, py - ry);
        if (d < W * .07) red = Math.max(red, 1 - d / (W * .07));
      }
      const pulse = .55 + .45 * Math.sin(t / 600 + i * .3 + j * .2);
      x.fillStyle = red > 0 ? `rgba(255,${40 + 60 * (1 - red)},${70 * (1 - red) + 58},${.35 + red * .55 * pulse})` : "rgba(168,197,214,.32)";
      x.beginPath(); x.arc(px, py, dr, 0, 6.28); x.fill();
    }
    // rota
    x.lineWidth = 2; x.strokeStyle = "#ff8a30"; x.shadowColor = "#ff8a30"; x.shadowBlur = 8; x.setLineDash([6, 6]); x.lineDashOffset = -t / 40;
    x.beginPath();
    for (let k = 0; k <= Math.min(prog, R.length - 1); k++) {
      const [ax, ay] = P(R[k].lon, R[k].lat);
      if (k === 0) { x.moveTo(ax, ay); continue; }
      const f = Math.min(1, prog - (k - 1));
      const [bx, by] = P(R[k - 1].lon, R[k - 1].lat);
      const mx = (ax + bx) / 2, my = Math.min(ay, by) - Math.abs(ax - bx) * .18;
      if (f >= 1) x.quadraticCurveTo(mx, my, ax, ay);
      else { // kısmi eğri
        const q = (s) => [(1 - s) ** 2 * bx + 2 * (1 - s) * s * mx + s * s * ax, (1 - s) ** 2 * by + 2 * (1 - s) * s * my + s * s * ay];
        for (let s = .05; s <= f; s += .05) x.lineTo(...q(s));
      }
    }
    x.stroke(); x.setLineDash([]); x.shadowBlur = 0;
    // pinler
    R.forEach((r, k) => {
      const [px, py] = P(r.lon, r.lat), on = k === sel, hv = k === hover, done = k <= reached;
      const col = on ? "#00dff5" : done ? "#ff8a30" : "#ff1f3a";
      if (on) {
        const pr = 10 + (t / 30 % 26);
        x.strokeStyle = `rgba(0,223,245,${1 - (pr - 10) / 26})`; x.lineWidth = 2; x.beginPath(); x.arc(px, py, pr, 0, 6.28); x.stroke();
      }
      x.fillStyle = col; x.shadowColor = col; x.shadowBlur = on || hv ? 16 : 6;
      x.beginPath(); x.arc(px, py, on || hv ? 6.5 : 4.5, 0, 6.28); x.fill(); x.shadowBlur = 0;
      if (on || hv) {
        x.font = "600 13px 'Chakra Petch', sans-serif"; x.fillStyle = "#fff";
        const label = r.city, tw = x.measureText(label).width, lx = clamp(px + 10, 4, W - tw - 6), ly = py - 10 < 14 ? py + 20 : py - 10;
        x.fillStyle = "rgba(7,11,20,.8)"; x.fillRect(lx - 4, ly - 13, tw + 8, 18);
        x.fillStyle = "#fff"; x.fillText(label, lx, ly);
      }
    });
  }
  function loop(t) {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    if (prog < R.length - 1) prog = Math.min(R.length - 1, prog + dt * (RM ? 99 : .9));
    draw(t);
    if (run) raf = requestAnimationFrame(loop);
  }
  function pick(e) {
    const r = c.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    let best = -1, bd = TOUCH ? 34 : 22;
    R.forEach((g, k) => { const [px, py] = P(g.lon, g.lat), d = Math.hypot(px - mx, py - my); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  c.addEventListener("pointermove", e => { hover = pick(e); c.style.cursor = hover >= 0 ? "pointer" : "crosshair"; });
  c.addEventListener("pointerleave", () => hover = -1);
  c.addEventListener("click", e => { const k = pick(e); if (k >= 0) select(k); });
  function select(k) {
    sel = (k + R.length) % R.length; Sfx.blip(700 + sel * 30);
    const r = R[sel];
    panel.innerHTML = `
      <div class="flag">${sel + 1}. bölge / 16</div>
      <h3>${r.city}</h3>
      <div class="sub">${r.country.charAt(0) + r.country.slice(1).toLocaleLowerCase("tr")}: ${r.sub}</div>
      <ol>${r.missions.map((m, i) => `<li><div><b>${m}</b><span>${TYPES[i]}</span></div></li>`).join("")}</ol>
      <div class="region-nav"><button data-d="-1" aria-label="Önceki bölge">Önceki</button><button data-d="1" aria-label="Sonraki bölge">Sonraki</button></div>`;
    $$("button", panel).forEach(b => b.addEventListener("click", () => select(sel + +b.dataset.d)));
  }
  select(0); size();
  addEventListener("resize", size);
  watch(c, v => { run = v; if (v) { t0 = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf); });
})();

/* ================= düşmanlar ================= */
(function foes() {
  const F = [
    { n: "Avcı Örümcek", img: "assets/cast/orumcek-saldiri.webp", hp: 60, dmg: 8, spd: 6, lock: [52, 42], weak: "Sırttaki kırmızı çekirdek",
      li: ["Zikzak çizerek hızla yaklaşır, yakın dövüşte saldırır", "Bazı görevlerde önce sivilleri hedef alır", "Hasar alınca ya da yaklaşınca sana döner"] },
    { n: "Savaş Androidi", img: "assets/cast/android-nisan.webp", hp: 120, dmg: 12, spd: 3.8, lock: [57, 26], weak: "Baş sensörü",
      li: ["Menzilli lazerle ateş eder, namlusundaki kırmızı parlama ateşten hemen önce yanar", "Siper alır", "Çok yaklaşırsan geri çekilir"] },
    { n: "Gözcü Drone", img: "assets/shots/yagmur.webp", hp: 45, dmg: 4, spd: 4.5, lock: [48, 38], weak: "Ön göz merceği",
      li: ["4–6 metre yükseklikte süzülür, projektörüyle sokağı tarar", "Seni görürse alarm verir, yakındaki robotlar ve takviye gelir", "Ateş etmez ama az canlıdır, vurulunca düşüp patlar"] },
    { n: "Kabuk Böceği", img: "assets/shots/emp.webp", hp: 150, dmg: 14, spd: 4, lock: [44, 55], weak: "EMP ile açılan kabuk",
      li: ["Kabuğu kapalıyken mermiler seker, yalnızca %20 hasar alır", "EMP darbesi kabuğu 5 saniye açar, bu sürede 1,5 kat hasar alır", "Yavaştır ama yakından sert vurur"] },
    { n: "NEXUS Titan", img: "assets/shots/titan.webp", hp: 2600, dmg: 20, spd: 2.2, lock: [30, 30], weak: "Göğüsteki kırmızı çekirdek, 2,5 kat hasar",
      li: ["9 metrelik dev mech, her bölgenin son görevinde bekler", "Topçu yağmuru: etrafına kırmızı halkalar, 1,2 saniye sonra patlama", "Ezici adım: yakına gelirsen şok dalgası, zıplayarak ya da kaçarak atlat", "İkinci fazda örümcek çağırır, üçüncü fazda öfkelenip hızlanır"] },
  ];
  const list = $("#foe-list"), card = $("#foe-card");
  list.innerHTML = F.map((f, i) => `<button class="foe-tab" role="tab" id="foe-${i}" aria-controls="foe-card" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${f.n}<small>${fmt(f.hp)} can</small></button>`).join("");
  const tabs = $$(".foe-tab", list);
  function show(i) {
    const f = F[i];
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
    card.setAttribute("aria-labelledby", "foe-" + i);
    card.innerHTML = `
      <div class="foe-img"><img src="${f.img}" alt="${f.n}" loading="lazy"><div class="scan"></div><div class="lock" style="left:50%;top:50%"></div></div>
      <div class="foe-info">
        <h3>${f.n}</h3>
        <div class="bars">
          <div class="bar"><span>Can</span><span class="t"><i style="width:0" data-w="${Math.min(100, Math.sqrt(f.hp / 2600) * 100)}"></i></span><b>${fmt(f.hp)}</b></div>
          <div class="bar"><span>Hasar</span><span class="t"><i style="width:0" data-w="${f.dmg / 20 * 100}"></i></span><b>${f.dmg}</b></div>
          <div class="bar"><span>Hız</span><span class="t"><i style="width:0" data-w="${f.spd / 6 * 100}"></i></span><b>${fmt(f.spd, 1)}</b></div>
        </div>
        <div class="weak">Zayıf nokta: ${f.weak}</div>
        <ul>${f.li.map(l => `<li>${l}</li>`).join("")}</ul>
      </div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $$(".bar i", card).forEach(b => b.style.width = b.dataset.w + "%");
      const l = $(".lock", card); l.style.left = f.lock[0] + "%"; l.style.top = f.lock[1] + "%";
    }));
    Sfx.blip(420);
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(i));
    t.addEventListener("keydown", e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); const n = (i + d + F.length) % F.length; tabs[n].focus(); show(n); }
    });
  });
  show(0);
})();

/* ================= Titan mini oyunu ================= */
const Titan = (() => {
  const A = $("#arena"), core = $("#core"), hpEl = $("#boss-hp"), phEl = $("#boss-phase"), msg = $("#arena-msg"), stat = $("#arena-stat");
  const MAX = 2600;
  let hp, phase, started, tStart, hits, taken, moveT, ringT, won, stunUntil = 0, active = false, timer;
  const corePos = { x: 55, y: 40 };
  function reset() {
    hp = MAX; phase = 1; started = false; hits = 0; taken = 0; won = false;
    A.classList.remove("won", "rage"); hpEl.style.transform = "scaleX(1)"; phEl.textContent = "Faz 1";
    $$(".ring,.dmg", A).forEach(n => n.remove());
    say(""); setStat(); moveCore();
  }
  function say(t, ms) { msg.textContent = t; msg.classList.toggle("on", !!t); if (ms) setTimeout(() => { if (msg.textContent === t) msg.classList.remove("on"); }, ms); }
  function setStat() {
    const s = started ? ((won ? won : performance.now()) - tStart) / 1000 : 0;
    stat.innerHTML = `Süre: ${fmt(s, 1)} sn &nbsp; İsabet: ${hits} &nbsp; Alınan topçu: ${taken}`;
  }
  function moveCore() {
    // çekirdek gövde bölgesinde gezer
    corePos.x = rnd(22, 42); corePos.y = rnd(22, 46);
    core.style.left = corePos.x + "%"; core.style.top = corePos.y + "%";
  }
  function pt(e) { const r = A.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; }
  A.addEventListener("pointerdown", e => {
    if (won) return;
    const p = pt(e);
    if (!started) { started = true; tStart = performance.now(); say("Savaş başladı", 900); }
    const cx = corePos.x / 100 * p.w, cy = corePos.y / 100 * p.h;
    const crit = Math.hypot(p.x - cx, p.y - cy) < Math.max(36, p.w * .045);
    const dmg = Math.round((crit ? 2.5 : 1) * rnd(34, 46));
    hp = Math.max(0, hp - dmg); hits++;
    const d = document.createElement("div"); d.className = "dmg" + (crit ? " crit" : ""); d.textContent = dmg;
    d.style.left = p.x + "px"; d.style.top = p.y + "px"; A.appendChild(d); setTimeout(() => d.remove(), 800);
    crit ? Sfx.boom(.25) : Sfx.laser(1300, "titan");
    hpEl.style.transform = `scaleX(${hp / MAX})`;
    const np = hp > MAX * 2 / 3 ? 1 : hp > MAX / 3 ? 2 : 3;
    if (np !== phase) { phase = np; phEl.textContent = "Faz " + phase; say(phase === 2 ? "Faz 2: örümcekler geliyor" : "Faz 3: Titan öfkelendi", 1400); A.classList.toggle("rage", phase === 3); Sfx.emp(); }
    if (hp <= 0) win();
    setStat();
  });
  function win() {
    won = performance.now(); A.classList.add("won"); Sfx.boom(.7); setTimeout(() => Sfx.boom(.5), 250);
    $$(".ring", A).forEach(n => n.remove());
    say("Titan düştü"); setStat();
  }
  function spawnRing() {
    const r = A.getBoundingClientRect();
    let mx = mouse.x - r.left, my = mouse.y - r.top;
    if (mx < 0 || my < 0 || mx > r.width || my > r.height) { mx = rnd(.2, .8) * r.width; my = rnd(.4, .85) * r.height; }
    const ring = document.createElement("div"); ring.className = "ring";
    ring.style.left = mx + "px"; ring.style.top = my + "px"; A.appendChild(ring);
    setTimeout(() => {
      ring.remove(); if (won || !active) return;
      const rr = A.getBoundingClientRect();
      if (Math.hypot(mouse.x - rr.left - mx, mouse.y - rr.top - my) < 50) {
        taken++; hp = Math.min(MAX, hp + 60); hpEl.style.transform = `scaleX(${hp / MAX})`;
        flash.className = "flash"; void flash.offsetWidth; flash.className = "flash hit"; Sfx.hit(); setStat();
      } else Sfx.boom(.15);
    }, 1200);
  }
  function tick() {
    if (!active || won) return;
    const now = performance.now();
    if (started && now > stunUntil) {
      moveT -= 100; ringT -= 100;
      if (moveT <= 0) { moveCore(); moveT = phase === 3 ? 700 : phase === 2 ? 1100 : 1500; }
      if (ringT <= 0) { spawnRing(); ringT = phase === 3 ? 900 : phase === 2 ? 1400 : 2000; }
    }
    if (started) setStat();
  }
  moveT = 1500; ringT = 2000;
  $("#arena-reset").addEventListener("click", reset);
  watch(A, v => { active = v; clearInterval(timer); if (v) timer = setInterval(tick, 100); });
  reset();
  return { stun() { stunUntil = performance.now() + 1000; if (active && !won) say("EMP: Titan 1 sn sersemledi", 1000); } };
})();

/* ================= cephanelik ================= */
(function arsenal() {
  const classesEl = $("#classes"), listEl = $("#weapons"), statsEl = $("#wstats"), c = $("#range");
  const B = D.base, Wp = D.weapons;
  let cls = 0, cur = null, mag = 0, reloading = false, W, H, x, run = false, raf, t0;
  let shots = [], parts = [], targets = [], muzzle = 0, shake = 0, zoom = 0;
  classesEl.innerHTML = B.map((b, i) => `<button role="tab" aria-selected="${i === 0}">${b.name}</button>`).join("");
  $$("button", classesEl).forEach((b, i) => b.addEventListener("click", () => setClass(i)));
  function stats(w) {
    const b = B.find(q => q.id === w.base);
    return { dmg: Math.round(b.damage * w.m[0]), pel: b.pellets, rate: b.rate * w.m[1], mag: Math.max(1, Math.round(b.mag * w.m[2])), range: Math.round(b.range * w.m[3]), b };
  }
  function setClass(i) {
    cls = i; Sfx.blip(600);
    $$("button", classesEl).forEach((b, k) => b.setAttribute("aria-selected", k === i));
    const list = Wp.filter(w => w.base === B[i].id);
    listEl.innerHTML = list.map(w => `<button class="wpn" aria-pressed="false" data-id="${w.id}" style="color:${w.color}">
      <i></i><span><b>${w.name}</b><small style="color:var(--steel)">${w.desc}</small></span><em style="color:${RAR[w.rar][1]}">${RAR[w.rar][0]}</em></button>`).join("");
    $$(".wpn", listEl).forEach(b => b.addEventListener("click", () => setWeapon(Wp.find(w => w.id === b.dataset.id))));
    setWeapon(list[0]);
  }
  function setWeapon(w) {
    cur = w; const s = stats(w); mag = s.mag; reloading = false;
    $$(".wpn", listEl).forEach(b => b.setAttribute("aria-pressed", b.dataset.id === w.id));
    $("#w-name").textContent = w.name;
    $("#w-desc").textContent = s.b.role;
    $("#w-name").style.color = w.color;
    statsEl.innerHTML = `
      <div><b>${s.pel > 1 ? s.dmg + "×" + s.pel : s.dmg}</b><small>hasar</small></div>
      <div><b>${fmt(s.rate, 1)}</b><small>atış / sn</small></div>
      <div><b>${s.mag}</b><small>şarjör</small></div>
      <div><b>${s.range} m</b><small>menzil</small></div>`;
    ammo();
  }
  function ammo() { $("#w-ammo").innerHTML = reloading ? "Şarjör değişiyor" : `${mag} / ${stats(cur).mag}`; }
  function size() { ({ w: W, h: H, x } = fitCanvas(c)); placeTargets(); }
  function placeTargets() {
    targets = [0, 1, 2].map(i => ({ x: W * (.62 + i * .13), y: H * (.42 + (i % 2) * .2), hp: 100, down: 0, hit: 0 }));
  }
  let burst = 0, burstT = 0;
  function trigger() {
    if (reloading || !cur) return;
    const k = cur.base, s = stats(cur);
    burst = { energy_rifle: 6, pistol: 3, plasma: 1, sniper: 1, heavy: 1, gatling: 28 }[k];
    burstT = 0;
  }
  function shoot() {
    const k = cur.base, s = stats(cur);
    if (mag <= 0) { reload(); burst = 0; return; }
    mag--; ammo();
    const mx = 40, my = H * .62, alive = targets.filter(t => !t.down);
    const tg = alive.length ? alive[Math.floor(Math.random() * alive.length)] : { x: W * .8, y: H * .5 };
    const n = k === "plasma" ? s.pel : 1, spread = { plasma: .16, gatling: .05, energy_rifle: .025, pistol: .02 }[k] || 0;
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(tg.y - my, tg.x - mx) + rnd(-spread, spread);
      const sp = k === "sniper" ? 9000 : k === "heavy" ? 700 : 2400;
      shots.push({ x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col: cur.color, k, dmg: s.dmg, life: 1.2, trail: [] });
    }
    muzzle = 1; shake = k === "heavy" ? 10 : k === "sniper" ? 8 : k === "plasma" ? 6 : 2;
    if (k === "sniper") zoom = 1;
    Sfx.shot(k);
  }
  function reload() {
    if (reloading) return; reloading = true; ammo(); Sfx.blip(300);
    setTimeout(() => { mag = stats(cur).mag; reloading = false; ammo(); Sfx.blip(900); }, 900);
  }
  function hitTarget(t, dmg, col, px, py) {
    t.hp -= dmg; t.hit = 1;
    for (let i = 0; i < 8; i++) parts.push({ x: px, y: py, vx: rnd(-200, 200), vy: rnd(-260, 80), life: rnd(.2, .5), col });
    if (t.hp <= 0 && !t.down) { t.down = 1; for (let i = 0; i < 24; i++) parts.push({ x: t.x, y: t.y, vx: rnd(-300, 300), vy: rnd(-380, 60), life: rnd(.4, .9), col: "#ff1f3a" }); Sfx.boom(.3); setTimeout(() => { t.down = 0; t.hp = 100; }, 1600); }
  }
  function step(dt) {
    if (burst > 0) { burstT -= dt; if (burstT <= 0) { shoot(); burst--; burstT = 1 / Math.min(stats(cur).rate * 1.5, 22); } }
    for (const s of shots) {
      s.trail.push([s.x, s.y]); if (s.trail.length > (s.k === "sniper" ? 2 : 5)) s.trail.shift();
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      for (const t of targets) {
        if (!t.down && Math.hypot(t.x - s.x, t.y - s.y) < 30) {
          if (s.k === "heavy") { targets.forEach(o => { if (!o.down && Math.hypot(o.x - s.x, o.y - s.y) < 120) hitTarget(o, s.dmg, s.col, o.x, o.y); }); for (let i = 0; i < 40; i++) parts.push({ x: s.x, y: s.y, vx: rnd(-400, 400), vy: rnd(-400, 200), life: rnd(.3, .8), col: s.col }); }
          else hitTarget(t, s.dmg, s.col, s.x, s.y);
          s.life = 0; break;
        }
      }
      if (s.x > W + 20) s.life = 0;
    }
    shots = shots.filter(s => s.life > 0);
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt; }
    parts = parts.filter(p => p.life > 0);
    targets.forEach(t => t.hit = Math.max(0, t.hit - dt * 5));
    muzzle = Math.max(0, muzzle - dt * 12); shake = Math.max(0, shake - dt * 40); zoom = Math.max(0, zoom - dt * 1.5);
  }
  function draw(t) {
    x.save(); x.clearRect(0, 0, W, H);
    x.translate(rnd(-shake, shake), rnd(-shake, shake));
    // zemin ızgarası
    x.strokeStyle = "rgba(0,223,245,.08)"; x.lineWidth = 1;
    for (let i = 0; i < 14; i++) { const yy = H * .7 + i * i * 2.2; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); }
    for (let i = -10; i <= 10; i++) { x.beginPath(); x.moveTo(W / 2 + i * 30, H * .7); x.lineTo(W / 2 + i * 160, H); x.stroke(); }
    // hedefler
    for (const g of targets) {
      if (g.down) continue;
      x.save(); x.translate(g.x, g.y);
      x.fillStyle = g.hit > 0 ? "#fff" : "#1b2130"; x.strokeStyle = "#ff1f3a"; x.lineWidth = 2;
      x.beginPath(); x.roundRect(-16, -8, 32, 44, 6); x.fill(); x.stroke();
      x.beginPath(); x.arc(0, -22, 14, 0, 6.28); x.fill(); x.stroke();
      x.fillStyle = "#ff1f3a"; x.shadowColor = "#ff1f3a"; x.shadowBlur = 12; x.fillRect(-8, -25, 16, 4); x.shadowBlur = 0;
      x.fillStyle = "rgba(255,255,255,.15)"; x.fillRect(-18, 44, 36, 4); x.fillStyle = "#ff1f3a"; x.fillRect(-18, 44, 36 * g.hp / 100, 4);
      x.restore();
    }
    x.globalCompositeOperation = "lighter";
    for (const s of shots) {
      x.strokeStyle = s.col; x.shadowColor = s.col; x.shadowBlur = 14; x.lineCap = "round";
      x.lineWidth = s.k === "heavy" ? 0 : s.k === "sniper" ? 4 : 3;
      if (s.k === "heavy") { x.fillStyle = s.col; x.beginPath(); x.arc(s.x, s.y, 9, 0, 6.28); x.fill(); }
      else if (s.trail.length) { x.beginPath(); x.moveTo(s.k === "sniper" ? 40 : s.trail[0][0], s.k === "sniper" ? H * .62 : s.trail[0][1]); x.lineTo(s.x, s.y); x.stroke(); }
    }
    x.shadowBlur = 0;
    for (const p of parts) { x.fillStyle = p.col; x.globalAlpha = clamp(p.life * 3, 0, 1); x.fillRect(p.x - 2, p.y - 2, 4, 4); }
    x.globalAlpha = 1;
    if (muzzle > 0 && cur) { const g = x.createRadialGradient(40, H * .62, 0, 40, H * .62, 40 * muzzle + 6); g.addColorStop(0, "#fff"); g.addColorStop(.3, cur.color); g.addColorStop(1, "transparent"); x.fillStyle = g; x.beginPath(); x.arc(40, H * .62, 46, 0, 6.28); x.fill(); }
    x.globalCompositeOperation = "source-over";
    // namlu
    if (cur) { x.fillStyle = "#2a3242"; x.fillRect(0, H * .62 - 7, 40, 14); x.fillStyle = cur.color; x.fillRect(6, H * .62 - 2, 26, 4); }
    x.restore();
    if (zoom > 0) { x.strokeStyle = `rgba(255,224,96,${zoom})`; x.lineWidth = 2; const r = 40 + (1 - zoom) * 200; x.beginPath(); x.arc(W * .75, H * .5, r, 0, 6.28); x.stroke(); }
  }
  function loop(t) { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; step(dt); draw(t); if (run) raf = requestAnimationFrame(loop); }
  $("#fire").addEventListener("click", trigger);
  c.addEventListener("pointerdown", trigger);
  size(); addEventListener("resize", size);
  setClass(0);
  watch(c, v => { run = v; if (v) { t0 = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf); });
})();

/* ================= kahramanlar (oyun verisinden SVG) ================= */
(function heroes() {
  const H = D.heroes.map(h => h.id === "aras" ? { ...h, armor: "#262c36", plate: "#3a424e", suit: "#14171c", energy: "#00dff5" } : h);
  const big = $("#hero-big"), roster = $("#roster"), filters = $("#filters");
  let filter = "all", sel = "aras";
  function svg(h, id) {
    const E = h.energy, A = h.armor, P = h.plate, S = h.suit, g = "g" + id;
    const sh = h.shoulders, hl = h.helmet, bk = h.back;
    let back = "";
    if (bk >= 1) back += `<rect x="34" y="40" width="32" height="34" rx="5" fill="${P}"/>`;
    if (bk >= 2) back += `<path d="M36 42 28 12M64 42 72 12" stroke="${P}" stroke-width="3"/><circle cx="28" cy="12" r="3" fill="${E}" filter="url(#${g})"/><circle cx="72" cy="12" r="3" fill="${E}" filter="url(#${g})"/>`;
    if (bk >= 3) back += `<path d="M36 50 6 34 14 74 36 66ZM64 50 94 34 86 74 64 66Z" fill="${A}" stroke="${E}" stroke-width="1.5" opacity=".95"/>`;
    if (bk >= 4) back += `<path d="M14 74 10 92M86 74 90 92" stroke="${E}" stroke-width="4" stroke-linecap="round" filter="url(#${g})"/>`;
    let shoulders = "";
    if (sh >= 1) { const w = 9 + sh * 3; shoulders = `<path d="M${36 - w} 46 Q${36 - w} ${36 - sh} 38 38 L40 52 Z" fill="${A}" stroke="${P}" stroke-width="1.5"/><path d="M${64 + w} 46 Q${64 + w} ${36 - sh} 62 38 L60 52 Z" fill="${A}" stroke="${P}" stroke-width="1.5"/>`;
      if (sh >= 3) shoulders += `<path d="M${30 - w / 2} 40 ${24 - w / 2} 28 ${34 - w / 2} 38M${70 + w / 2} 40 ${76 + w / 2} 28 ${66 + w / 2} 38" fill="${P}"/>`; }
    let head;
    if (hl === 0) head = `<circle cx="50" cy="25" r="10" fill="#c8946b"/><path d="M40 23q2-11 10-11t10 11q-3-6-10-6t-10 6" fill="#2b2420"/>`;
    else {
      head = `<path d="M38 28q0-16 12-16t12 16v4q-12 4-24 0Z" fill="${A}" stroke="${P}" stroke-width="1.5"/><path d="M41 24h18l-2 5H43Z" fill="${E}" filter="url(#${g})"/>`;
      if (hl >= 2) head += `<path d="M50 12 V4" stroke="${P}" stroke-width="4" stroke-linecap="round"/>`;
      if (hl >= 3) head += `<path d="M39 18 32 8 41 14M61 18 68 8 59 14" fill="${P}"/>`;
      if (hl >= 4) head += `<path d="M42 31h16l-3 5H45Z" fill="${P}"/><circle cx="45" cy="26.5" r="1.6" fill="#fff"/><circle cx="55" cy="26.5" r="1.6" fill="#fff"/>`;
    }
    return `<svg viewBox="0 0 100 140" role="img" aria-label="${h.name}"><defs><filter id="${g}" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <ellipse cx="50" cy="134" rx="26" ry="4" fill="${E}" opacity=".25"/>
      ${back}
      <path d="M40 80h9v52h-11ZM51 80h9l2 52H51Z" fill="${S}"/>
      <path d="M38 100h11v8H38ZM51 100h11v8H51Z" fill="${A}"/>
      <path d="M36 126h13v8H34ZM51 126h13l2 8H51Z" fill="${A}"/>
      <path d="M30 46 24 80 30 82 38 54ZM70 46 76 80 70 82 62 54Z" fill="${S}"/>
      <path d="M24 74h7v8h-8ZM69 74h7l1 8h-8Z" fill="${A}"/>
      <path d="M36 38h28l4 10-4 36H36l-4-36Z" fill="${A}"/>
      <path d="M40 44h20l-2 20H42Z" fill="${P}"/>
      <circle cx="50" cy="53" r="4.5" fill="${E}" filter="url(#${g})"/>
      <path d="M38 70h24M38 76h24" stroke="${E}" stroke-width="1" opacity=".6"/>
      ${shoulders}
      <rect x="45" y="32" width="10" height="8" fill="${S}"/>
      ${head}
    </svg>`;
  }
  function show(id) {
    sel = id; const h = H.find(q => q.id === id), [rn, rc] = RAR[h.rar];
    big.style.setProperty("--glow", h.energy + "44");
    big.innerHTML = `${svg(h, "big")}
      <div class="rar" style="color:${rc}">${rn}</div>
      <h3>${h.name}</h3><div>${h.title}</div>
      <div class="hstats">
        <div><b>${h.hp ? "+" + h.hp : "100"}</b><small>${h.hp ? "ek can" : "can"}</small></div>
        <div><b>${h.spd === 1 ? "×1" : "%" + Math.round((h.spd - 1) * 100)}</b><small>hız</small></div>
        <div><b>${h.dmg === 1 ? "×1" : "%" + Math.round((h.dmg - 1) * 100)}</b><small>hasar</small></div>
      </div>
      <p style="margin:14px auto 0;font-size:.9rem">${h.rar === "start" ? "Oyuna onunla başlarsın." : `${ADS[h.rar]} ödüllü reklamla açılır.`}</p>`;
    $$(".chip", roster).forEach(c => c.setAttribute("aria-pressed", c.dataset.id === id));
    Sfx.blip(800);
  }
  function render() {
    const list = H.filter(h => filter === "all" || h.rar === filter);
    roster.innerHTML = list.map((h, i) => `<button class="chip" data-id="${h.id}" aria-pressed="${h.id === sel}" style="--rc:${RAR[h.rar][1]}">${svg(h, "c" + i)}<span>${h.name}</span></button>`).join("");
    $$(".chip", roster).forEach(c => c.addEventListener("click", () => show(c.dataset.id)));
  }
  const F = [["all", "Hepsi", "#f2f7fb"], ["normal", "Normal"], ["nadir", "Nadir"], ["epik", "Epik"], ["efsanevi", "Efsanevi"]];
  filters.innerHTML = F.map(([k, n, c]) => `<button data-f="${k}" aria-pressed="${k === "all"}" style="color:${c || RAR[k][1]}">${n} <small>${k === "all" ? H.length : H.filter(h => h.rar === k).length}</small></button>`).join("");
  $$("button", filters).forEach(b => b.addEventListener("click", () => {
    filter = b.dataset.f; $$("button", filters).forEach(q => q.setAttribute("aria-pressed", q === b)); render();
  }));
  render(); show("aras");
})();

/* ================= galeri ================= */
(function gallery() {
  const S = [
    ["yagmur", "Yağmurlu İstanbul", "Sefer gece, ıslak sokaklarda başlar"],
    ["market", "Market 24 önü", "Bir gözcü drone sokağı tarıyor"],
    ["lazer", "Androidle çatışma", "Kırmızı parlama ateşin habercisi"],
    ["tunel", "Metro tüneli", "Avcı örümcekler karanlıktan çıkar"],
    ["orumcek", "Raylar üstünde", "Örümcek sürüsü yukarıdan"],
    ["android", "Kırmızı alarm", "Savaş androidi meydanda"],
    ["emp", "EMP darbesi", "Sürü sersemledi, şimdi vur"],
    ["kalkan", "Kalkan açık", "Lazerler enerji kubbesinden seker"],
    ["jenerator", "Ana jeneratör", "Hackle, sonra savun"],
    ["kopru", "Gün batımında köprü", "Boğaz'ın son kalesi"],
    ["titan-golge", "Ufukta bir gölge", "Titan geliyor"],
    ["titan", "Topçu yağmuru", "Kırmızı halkalardan uzak dur"],
    ["titan-dustu", "Titan düştü", "Sıradaki şehir seni bekliyor"],
  ];
  const sec = $("#goruntuler"), track = $("#track"), idx = $("#shot-idx");
  track.innerHTML = S.map(([f, t, s]) => `<figure class="shot"><img src="assets/shots/${f}-sm.webp" srcset="assets/shots/${f}-sm.webp 800w, assets/shots/${f}.webp 1600w" sizes="(max-width:900px) 68vw, 880px" alt="${t}: ${s}" loading="lazy" width="1600" height="900"><figcaption>${t}<small>${s}</small></figcaption></figure>`).join("");
  function measure() { sec.style.setProperty("--h", (track.scrollWidth - innerWidth + innerHeight * 1.2) + "px"); upd(); }
  function upd() {
    const r = sec.getBoundingClientRect(), max = track.scrollWidth - innerWidth + innerWidth * .04;
    const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    track.style.transform = `translateX(${-p * max}px)`;
    idx.textContent = String(Math.min(S.length, Math.floor(p * S.length) + 1)).padStart(2, "0") + "/" + S.length;
  }
  addEventListener("scroll", upd, { passive: true }); addEventListener("resize", measure);
  addEventListener("load", measure); measure();
})();

/* ================= slogan + sayılar ================= */
(function band() {
  const L = [["tr", "Türkçe", "İnsanlığın son umudu"], ["en", "English", "Humanity's last hope"], ["zh", "中文", "人类最后的希望"], ["hi", "हिन्दी", "मानवता की आख़िरी उम्मीद"], ["es", "Español", "La última esperanza de la humanidad"], ["ar", "العربية", "أمل البشرية الأخير"], ["fr", "Français", "Le dernier espoir de l'humanité"], ["bn", "বাংলা", "মানবজাতির শেষ আশা"], ["pt", "Português", "A última esperança da humanidade"], ["ru", "Русский", "Последняя надежда человечества"], ["id", "Bahasa Indonesia", "Harapan terakhir umat manusia"]];
  const el = $("#slogan"), sp = $("span", el), lang = $("#slogan-lang");
  let i = 0, iv;
  watch(el, v => {
    clearInterval(iv);
    if (v && !RM) iv = setInterval(() => {
      sp.classList.add("out");
      setTimeout(() => { i = (i + 1) % L.length; sp.textContent = L[i][2]; el.lang = L[i][0]; el.dir = L[i][0] === "ar" ? "rtl" : "ltr"; lang.textContent = L[i][1]; sp.classList.remove("out"); }, 400);
    }, 2200);
  });
  let done = false;
  watch($("#numbers"), v => {
    if (!v || done) return; done = true;
    $$("#numbers b").forEach(b => {
      const n = +b.dataset.n, t0 = performance.now(), dur = RM ? 1 : 1400;
      const f = t => { const p = clamp((t - t0) / dur, 0, 1); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  });
})();

})();
