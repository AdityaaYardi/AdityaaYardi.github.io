"use client";

import { useEffect, useRef, useState } from "react";
import { coil } from "@/data/coil";

/**
 * The coil's real winding path, turning anticlockwise about its y axis as it does
 * on a winding machine, with an xyz frame at points along it. The orange point
 * stays at the top, on the highest point of the path. The frame colours match the
 * two CAD views beside it: normals red, tangents green; blue completes the frame.
 * It runs only while on screen, can be paused, and stands still under reduced motion.
 */

type V = readonly [number, number, number];

const N = coil.length;
const add = (a: V, b: V, s: number): V => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

const points = coil.map((r): V => [r[0] / 1000, r[1] / 1000, r[2] / 1000]);
const normals = coil.map((r) => unit([r[3], r[4], r[5]]));
const tangents = points.map((_, i) => unit(add(points[(i + 1) % N], points[(i + N - 1) % N], -1)));
const sides = points.map((_, i) => unit(cross(tangents[i], normals[i])));

const AXES = [
  { directions: tangents, colour: "#0f9d3f" },
  { directions: normals, colour: "#e0201b" },
  { directions: sides, colour: "#2353e0" },
];

const FRAME_EVERY = 5;
const FRAME_LENGTH = 0.24;
const VIEW_SIZE = 2.85;
/** Direction of view around z, matching the CAD views; level, so z is straight up. */
const VIEW_ANGLE = 0.6;
const TURN_SECONDS = 16;

function draw(canvas: HTMLCanvasElement, seconds: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = "round";

  const tokens = getComputedStyle(canvas);
  const ink = tokens.getPropertyValue("--color-ink");
  const accent = tokens.getPropertyValue("--color-accent");

  const angle = (seconds / TURN_SECONDS) * Math.PI * 2;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [cv, sv] = [Math.cos(VIEW_ANGLE), Math.sin(VIEW_ANGLE)];
  const scale = Math.min(width, height) / VIEW_SIZE;
  // Returns screen x, screen y and depth (larger is nearer).
  const project = (p: V): V => {
    const x = c * p[0] + s * p[2];
    const z = c * p[2] - s * p[0];
    return [width / 2 - (cv * x + sv * p[1]) * scale, height / 2 - z * scale, cv * p[1] - sv * x];
  };

  const lines: { a: V; b: V; colour: string; weight: number }[] = [];
  const path = points.map(project);
  for (let i = 0; i < N; i++) {
    lines.push({ a: path[i], b: path[(i + 1) % N], colour: ink, weight: 1.75 });
    if (i % FRAME_EVERY) continue;
    for (const { directions, colour } of AXES) {
      const tip = project(add(points[i], directions[i], FRAME_LENGTH));
      lines.push({ a: path[i], b: tip, colour, weight: 1.5 });
    }
  }

  // Far to near; the far side is lighter so the turn reads as depth.
  lines.sort((p, q) => p.a[2] + p.b[2] - q.a[2] - q.b[2]);
  for (const { a, b, colour, weight } of lines) {
    ctx.globalAlpha = Math.min(1, Math.max(0.4, 0.75 + (a[2] + b[2]) * 0.2));
    ctx.strokeStyle = colour;
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // The point stays on the highest part of the path. Averaging the position of
  // the samples level with the peak lets it glide when a flat side passes over.
  let top = 0;
  for (let i = 1; i < N; i++) if (path[i][1] < path[top][1]) top = i;
  let sum = 0;
  let total = 0;
  for (let k = -15; k <= 15; k++) {
    const weight = Math.exp((path[top][1] - path[(top + k + N) % N][1]) / (scale * 0.008));
    sum += weight * k;
    total += weight;
  }
  const at = top + N + sum / total;
  const from = path[Math.floor(at) % N];
  const to = path[(Math.floor(at) + 1) % N];
  const part = at % 1;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part, 5, 0, Math.PI * 2);
  ctx.fill();
}

const VIEWS = [
  {
    src: "/images/coil-normals.png",
    alt: "CAD view of the coil former with red normal vectors along the winding path",
    caption: "Fig. 1: Normals",
  },
  {
    src: "/images/coil-tangents.png",
    alt: "CAD view of the coil former with green tangent vectors along the winding path",
    caption: "Fig. 2: Tangents",
  },
];

export function CoilFigure() {
  const ref = useRef<HTMLCanvasElement>(null);
  const seconds = useRef(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let visible = false;

    const tick = (now: number) => {
      if (last) seconds.current += Math.min(now - last, 100) / 1000;
      last = now;
      draw(canvas, seconds.current);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (playing && visible && !reduced.matches) frame = requestAnimationFrame(tick);
    };

    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resized = new ResizeObserver(() => draw(canvas, seconds.current));
    onScreen.observe(canvas);
    resized.observe(canvas);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      onScreen.disconnect();
      resized.disconnect();
      reduced.removeEventListener("change", sync);
    };
  }, [playing]);

  return (
    <div className="coil">
      <div className="coil__grid">
        <div className="coil__path">
          <canvas
            ref={ref}
            className="coil__canvas"
            role="img"
            aria-label="Rotating 3D view of the non-planar winding path with xyz frames at points along it"
          />
          <button
            type="button"
            className="coil__toggle"
            aria-label={playing ? "Pause path rotation" : "Play path rotation"}
            onClick={() => setPlaying((value) => !value)}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4 2.5v11l9-5.5z"} />
            </svg>
          </button>
        </div>
        {VIEWS.map((view) => (
          <figure key={view.src} className="coil__view">
            <img src={view.src} alt={view.alt} width={500} height={500} loading="lazy" />
            <figcaption className="t-label">{view.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
