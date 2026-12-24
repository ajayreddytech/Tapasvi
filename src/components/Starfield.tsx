"use client";

import { useEffect, useRef } from "react";

/** Twinkling starfield on a canvas. Pauses when the app is hidden and respects reduced motion. */
export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let raf = 0;
    type Star = { x: number; y: number; r: number; s: number; p: number; gold: boolean };
    let stars: Star[] = [];

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const tw = 0.5 + 0.5 * Math.sin((now / 1000) * s.s * 2 + s.p);
        ctx.globalAlpha = 0.2 + 0.8 * tw;
        ctx.fillStyle = s.gold ? "#ffd58a" : "#f5ead8";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // The twinkle is slow, so 30 frames a second looks the same and leaves the main thread free for taps and animation.
    let last = 0;
    const loop = (now: number) => {
      if (now - last >= 33) {
        last = now;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(160, Math.round((w * h) / 9000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.2,
        s: Math.random() * 0.8 + 0.3,
        p: Math.random() * Math.PI * 2,
        gold: Math.random() < 0.18,
      }));
      draw(performance.now());
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!reduce && document.visibilityState === "visible") raf = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!reduce) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="fixed inset-0 -z-10 h-full w-full" aria-hidden="true" />;
}
