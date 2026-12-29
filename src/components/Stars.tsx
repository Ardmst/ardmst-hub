"use client";

import { useEffect, useRef } from "react";

/**
 * The page's background: stars (after "Stars" by bundui, 21st.dev; drawn anew for this site) over
 * one soft light from below (after ibelick's background snippets), which is CSS (`.sky`).
 *
 * Three depths of stars drift slowly upwards. They lean away from the pointer and pass by as the
 * page scrolls, the near ones more. Around the pointer they light up and join into a constellation;
 * a click pushes them apart for a moment. Where there is no mouse that spot wanders by itself and
 * goes to where the screen is touched. With reduced motion one still frame is drawn.
 *
 * The colours are the theme's: `color` for the stars, `--accent` for the lit ones (site.css).
 */

interface Star {
  x: number;
  y: number;
  /** 0 far, 1 near. */
  depth: number;
  size: number;
  phase: number;
}

interface Push {
  x: number;
  y: number;
  born: number;
}

const DEPTHS = [
  { share: 0.5, depth: 0.25, size: 0.7 },
  { share: 0.32, depth: 0.55, size: 1.05 },
  { share: 0.18, depth: 1, size: 1.5 },
];
const EDGE = 60; // px beyond the screen, so nothing appears or leaves in view
const DRIFT = 13; // px a second, for the nearest
const REACH = 240; // px around the pointer that light up
const JOIN = 145; // px between two stars that get a line
const PUSH_LIFE = 1300; // ms

const wrap = (value: number, size: number) => ((value % size) + size) % size;

export function Stars() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let pushes: Push[] = [];
    let ink = "#fff";
    let glow = "169 199 255";
    let frame = 0;
    let last = 0;
    let scrolled = window.scrollY;
    let speed = 0; // of the page, px a frame, smoothed
    let mouse = false;
    let touched = -Infinity;
    const spot = { x: 0, y: 0, tx: 0, ty: 0 };

    const colours = () => {
      const style = getComputedStyle(el);
      ink = style.color;
      const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(style.getPropertyValue("--accent").trim());
      if (hex) glow = hex.slice(1).map((part) => parseInt(part, 16)).join(" ");
    };

    const size = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const first = !w;
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * scale);
      el.height = Math.round(h * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.min(420, Math.round((w * h) / 4000));
      stars = DEPTHS.flatMap(({ share, depth, size: base }) =>
        Array.from({ length: Math.round(count * share) }, () => ({
          x: Math.random() * (w + EDGE * 2),
          y: Math.random() * (h + EDGE * 2),
          depth,
          size: base * (0.8 + Math.random() * 0.5),
          phase: Math.random() * 6.28,
        })),
      );
      if (first) Object.assign(spot, { x: w * 0.7, y: h * 0.35, tx: w * 0.7, ty: h * 0.35 });
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      const s = time / 1000;
      const strength = mouse ? 1 : 0.7;
      const near: { x: number; y: number; lit: number }[] = [];
      const streak = Math.max(-34, Math.min(34, speed * 0.55));

      ctx.lineCap = "round";
      for (const star of stars) {
        let x = wrap(star.x, w + EDGE * 2) - EDGE - (spot.x - w / 2) * 0.055 * star.depth;
        let y = wrap(star.y - (s * DRIFT + scrolled * 0.24) * star.depth, h + EDGE * 2) - EDGE - (spot.y - h / 2) * 0.055 * star.depth;
        for (const push of pushes) {
          const dx = x - push.x;
          const dy = y - push.y;
          const far = Math.hypot(dx, dy) || 1;
          const age = (time - push.born) / PUSH_LIFE;
          const by = Math.sin(age * Math.PI) * (1 - age) * 90 * Math.exp(-far / 170) * (0.4 + star.depth);
          x += (dx / far) * by;
          y += (dy / far) * by;
        }
        const lit = Math.max(0, 1 - Math.hypot(x - spot.x, y - spot.y) / REACH) * strength;
        if (lit > 0 && star.depth > 0.3) near.push({ x, y, lit });

        const shine = 0.62 + 0.38 * Math.sin(s * 1.1 + star.phase);
        const r = star.size * (1 + lit * 0.7);
        ctx.globalAlpha = (0.28 + star.depth * 0.5) * shine;
        ctx.fillStyle = ink;
        ctx.strokeStyle = ink;
        const tail = streak * star.depth;
        if (Math.abs(tail) > 1.5) {
          ctx.lineWidth = r * 1.7;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + tail);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 6.2832);
          ctx.fill();
        }
        if (lit > 0) {
          ctx.globalAlpha = lit;
          ctx.fillStyle = `rgb(${glow})`;
          ctx.beginPath();
          ctx.arc(x, y, r * 1.15, 0, 6.2832);
          ctx.fill();
        }
      }

      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgb(${glow})`;
      for (let i = 0; i < near.length; i++) {
        for (let j = i + 1; j < near.length; j++) {
          const gap = Math.hypot(near[i].x - near[j].x, near[i].y - near[j].y);
          if (gap > JOIN) continue;
          ctx.globalAlpha = Math.min(near[i].lit, near[j].lit) * (1 - gap / JOIN) * 0.95;
          ctx.beginPath();
          ctx.moveTo(near[i].x, near[i].y);
          ctx.lineTo(near[j].x, near[j].y);
          ctx.stroke();
        }
      }
      // with a mouse, the pointer is one of the constellation
      if (mouse) {
        for (const star of near) {
          ctx.globalAlpha = star.lit * 0.5;
          ctx.beginPath();
          ctx.moveTo(spot.x, spot.y);
          ctx.lineTo(star.x, star.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (time: number) => {
      const dt = Math.min(50, last ? time - last : 16);
      last = time;
      const now = window.scrollY;
      speed += ((now - scrolled) * (16 / dt) - speed) * 0.2;
      scrolled = now;
      if (!mouse && time - touched > 2600) {
        spot.tx = w * (0.5 + 0.34 * Math.sin(time / 6900));
        spot.ty = h * (0.45 + 0.3 * Math.cos(time / 8700));
      }
      const k = 1 - Math.exp(-dt / (mouse ? 120 : 460));
      spot.x += (spot.tx - spot.x) * k;
      spot.y += (spot.ty - spot.y) * k;
      pushes = pushes.filter((push) => time - push.born < PUSH_LIFE);
      // nothing to see while a game covers the page: its frames come first
      if (!("full" in document.documentElement.dataset)) draw(time);
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      scrolled = calm.matches ? 0 : window.scrollY;
      if (calm.matches) draw(0);
      else if (!document.hidden) frame = requestAnimationFrame(tick);
    };

    const look = (e: PointerEvent) => {
      if (e.pointerType === "mouse") mouse = true;
      else touched = performance.now();
      spot.tx = e.clientX;
      spot.ty = e.clientY;
    };
    const press = (e: MouseEvent) => {
      // detail 0 is the keyboard's click, which has no place
      if (e.detail && !calm.matches) pushes = [...pushes.slice(-2), { x: e.clientX, y: e.clientY, born: performance.now() }];
    };
    const resize = () => {
      // a phone's address bar changes the window's height all the time; only a real change counts
      if (el.clientWidth === w && el.clientHeight === h) return;
      size();
      if (calm.matches) draw(0);
    };

    colours();
    size();
    run();
    el.dataset.on = "";
    const theme = new MutationObserver(() => {
      colours();
      if (calm.matches) draw(0);
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("pointerdown", look, { passive: true });
    window.addEventListener("click", press, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", run);
    calm.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      window.removeEventListener("pointermove", look);
      window.removeEventListener("pointerdown", look);
      window.removeEventListener("click", press);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", run);
      calm.removeEventListener("change", run);
    };
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvas} className="sky__stars" />
    </div>
  );
}
