import { useEffect, useRef } from "react";

type Star = { x: number; y: number; r: number; baseOp: number; phase: number; speed: number };

export default function SpaceBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0;

    function resize() {
      if (!canvas) return;
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    // ── Star layers (initialized once) ──────────────────────────────────────
    const layer1: Star[] = Array.from({ length: 80 }, () => ({
      x: Math.random(), y: Math.random(),
      r: 0.5, baseOp: 0.3 + Math.random() * 0.3,
      phase: 0, speed: 0,
    }));
    const layer2: Star[] = Array.from({ length: 30 }, () => ({
      x: Math.random(), y: Math.random(),
      r: 0.75, baseOp: 0.5 + Math.random() * 0.3,
      phase: 0, speed: 0.5,
    }));
    const layer3: Star[] = Array.from({ length: 8 }, () => ({
      x: Math.random(), y: Math.random(),
      r: 1, baseOp: 0.55 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: 4 + Math.random() * 4,
    }));

    function drawFrame(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);

      // ── 1. Nebula (screen blend) ─────────────────────────────────────────
      ctx.globalCompositeOperation = "screen";

      const vx = W * 0.35 + W * 0.12 * Math.sin(t / 25);
      const vy = H * 0.40 + H * 0.10 * Math.sin(t / 25 * 1.3);
      const vg = ctx.createRadialGradient(vx, vy, 0, vx, vy, W * 0.42);
      vg.addColorStop(0, "hsla(280,50%,18%,0.32)");
      vg.addColorStop(1, "hsla(280,50%,18%,0)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      const cx2 = W * 0.65 + W * 0.10 * Math.sin(t / 31 + 2.1);
      const cy2 = H * 0.55 + H * 0.12 * Math.cos(t / 31);
      const cg = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, W * 0.38);
      cg.addColorStop(0, "hsla(200,60%,18%,0.26)");
      cg.addColorStop(1, "hsla(200,60%,18%,0)");
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = "source-over";

      // ── 2. Stars ─────────────────────────────────────────────────────────
      for (const s of layer1) {
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,220,255,${s.baseOp})`;
        ctx.fill();
      }

      const drift = (t * 0.5) % 1;
      for (const s of layer2) {
        const x = ((s.x - drift + 1) % 1) * W;
        ctx.beginPath();
        ctx.arc(x, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210,228,255,${s.baseOp})`;
        ctx.fill();
      }

      for (const s of layer3) {
        const op = s.baseOp + 0.28 * Math.sin(t / s.speed + s.phase);
        const clamped = Math.max(0.05, Math.min(1, op));
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180,240,255,${clamped})`;
        ctx.fill();
      }

      // ── 3. Glowing orb ───────────────────────────────────────────────────
      const isMobile = W < 480;
      const orbR = isMobile ? 40 : 60;
      const ox = W - orbR * 1.6 + 28 * Math.cos((t / 60) * Math.PI * 2);
      const oy = H - orbR * 1.6 + 16 * Math.sin((t / 60) * Math.PI * 2);

      const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, orbR);
      og.addColorStop(0,   "rgba(0,210,240,0.22)");
      og.addColorStop(0.5, "rgba(120,60,210,0.10)");
      og.addColorStop(1,   "rgba(0,0,0,0)");
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Ring that rotates at a different speed
      const ringAngle = (t / 45) * Math.PI * 2;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ringAngle);
      ctx.beginPath();
      ctx.arc(0, 0, orbR + 9, 0, Math.PI * 1.6);
      ctx.strokeStyle = "rgba(0,210,240,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    if (prefersReduced) {
      drawFrame(0);
      return () => { window.removeEventListener("resize", resize); };
    }

    // ── rAF loop — 30fps cap ─────────────────────────────────────────────────
    const INTERVAL = 1000 / 30;
    let last = 0;
    let raf = 0;

    function loop(ts: number) {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (ts - last < INTERVAL) return;
      last = ts;
      drawFrame(ts / 1000);
    }

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}
