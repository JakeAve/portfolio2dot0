import { useEffect, useRef } from "preact/hooks";

// Gilded engraving plate: two mirrored families of gold hairlines interfering
// into moire, with slow guilloche rosettes turning behind them. Scroll opens
// and closes the moire angle; the pointer bulges the line field like a lens.
// Replaces a 5.7 MB looping video with ~3 kB of canvas.

export default function Linework() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    const sec = cv?.closest("section");
    const ctx = cv?.getContext("2d", { alpha: false });
    if (!cv || !sec || !ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // dark: gold light on a night plate; light: darker gold ink on paper
    const scheme = matchMedia("(prefers-color-scheme: dark)");

    let W = 0, H = 0, grad: CanvasGradient | null = null;
    let running = false, t = 0;

    // targets vs eased values -> everything has inertia, nothing snaps
    const s = { scroll: .5, sx: .5, px: .5, py: .5, mx: .5, my: .5, lens: 0, lensT: 0 };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.75);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      grad = ctx.createLinearGradient(0, 0, W, H);
      const dark = scheme.matches;
      grad.addColorStop(0, dark ? "#f59e0b" : "#b45309");
      grad.addColorStop(.42, dark ? "#fcd34d" : "#a16207");
      grad.addColorStop(.62, dark ? "#fbbf24" : "#b7791f");
      grad.addColorStop(1, "#be123c");
      if (reduced) draw();
    };

    const pointer = (e: PointerEvent | TouchEvent) => {
      const p = "touches" in e ? e.touches[0] : e;
      if (!p) return;
      const r = cv.getBoundingClientRect();
      s.px = (p.clientX - r.left) / r.width;
      s.py = (p.clientY - r.top) / r.height;
      s.lensT = 1;
    };
    const leave = () => s.lensT = 0;

    const readScroll = () => {
      const r = sec.getBoundingClientRect();
      // 0 = section entering from below, 1 = fully passed
      s.scroll = 1 - (r.top + r.height) / (innerHeight + r.height);
    };

    // two mirrored families of hairlines -> moire
    function family(sign: number, phase: number, lines: number, alpha: number) {
      const spread = 0.10 + 0.055 * Math.sin(s.sx * Math.PI * 2); // scroll opens/closes the angle
      const step = H / lines, amp = Math.min(H, W) * 0.038;
      const lx = s.mx * W, ly = s.my * H;
      const R = Math.min(W, H) * 0.42, R2 = R * R;
      const pull = s.lens * Math.min(W, H) * 0.10;
      const dx = Math.max(9, W / 90); // sample step, capped both ways

      ctx!.save();
      ctx!.translate(W / 2, H / 2);
      ctx!.rotate(sign * spread);
      ctx!.translate(-W / 2, -H / 2);
      ctx!.globalAlpha = alpha;
      ctx!.beginPath();
      for (let i = -2; i <= lines + 2; i++) {
        const y0 = i * step;
        const k = y0 * 0.006;
        for (let x = -40, first = true; x <= W + 40; x += dx) {
          let y = y0 +
            amp * Math.sin(x * 0.0055 + k + phase) +
            amp * 0.55 * Math.sin(x * 0.0131 - phase * 1.37 + k * 2.1) +
            amp * 0.28 * Math.sin(y0 * 0.021 + phase * 0.61);
          let X = x;
          if (pull > 0.5) { // pointer lens: radial bulge
            const ax = x - lx, ay = y - ly, d2 = ax * ax + ay * ay;
            const f = pull * R2 / (d2 + R2) / Math.sqrt(d2 + 1);
            X += ax * f;
            y += ay * f;
          }
          first ? (ctx!.moveTo(X, y), first = false) : ctx!.lineTo(X, y);
        }
      }
      ctx!.stroke();
      ctx!.restore();
    }

    // guilloche rosette: hypotrochoid, one continuous path. The ratio drifts a
    // hair off the integer so the curve precesses over `turns` and lays down an
    // engraved band instead of a single closed flower.
    function rosette(
      radius: number,
      lobes: number,
      spin: number,
      alpha: number,
      turns: number,
    ) {
      const cx = W / 2, cy = H / 2, r = radius / lobes;
      // detune ~1/turns closes the band exactly; scroll wobbles it open and shut
      const k = (lobes - 1) + 1 / turns + 0.018 * Math.sin(s.sx * Math.PI * 2);
      const seg = 170 * turns;
      ctx!.globalAlpha = alpha;
      ctx!.beginPath();
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2 * turns + spin;
        const x = cx + (radius - r) * Math.cos(a) + r * Math.cos(a * k);
        const y = cy + (radius - r) * Math.sin(a) - r * Math.sin(a * k);
        i ? ctx!.lineTo(x, y) : ctx!.moveTo(x, y);
      }
      ctx!.stroke();
    }

    function draw() {
      ctx!.globalCompositeOperation = "source-over";
      ctx!.globalAlpha = 1;
      const dark = scheme.matches;
      ctx!.fillStyle = dark ? "#171717" : "#f7f2e6";
      ctx!.fillRect(0, 0, W, H);

      // dark: overlaps ignite -> interference reads as light; paper: ink darkens
      ctx!.globalCompositeOperation = dark ? "lighter" : "multiply";
      ctx!.strokeStyle = grad!;
      ctx!.lineWidth = 1;
      ctx!.lineJoin = "round";

      const lines = Math.round(Math.min(34, Math.max(16, H / 26)));
      const ph = t * 0.00021 + s.sx * 7.0;
      const k = dark ? 1 : 1.5; // ink needs more body than light does
      family(1, ph, lines, .40 * k);
      family(-1, ph * 0.83 + 2, lines, .34 * k);

      const R = Math.min(W, H) * 0.60;
      const spin = t * 0.00007 + s.sx * 2.2;
      rosette(R, 7, spin, .26 * k, 16);
      rosette(R * 1.3, 12, -spin * 0.6, .16 * k, 14);

      // center hush: keeps the card legible, edges stay gilded
      ctx!.globalCompositeOperation = "source-over";
      ctx!.globalAlpha = 1;
      const v = ctx!.createRadialGradient(
        W / 2,
        H / 2,
        0,
        W / 2,
        H / 2,
        Math.max(W, H) * 0.62,
      );
      const hush = dark ? "23,23,23" : "247,242,230";
      v.addColorStop(0, `rgba(${hush},.92)`);
      v.addColorStop(.42, `rgba(${hush},.66)`);
      v.addColorStop(1, `rgba(${hush},0)`);
      ctx!.fillStyle = v;
      ctx!.fillRect(0, 0, W, H);
    }

    let raf = 0;
    const frame = (now: number) => {
      if (!running) return;
      t = now;
      readScroll();
      s.sx += (s.scroll - s.sx) * 0.06; // inertial scroll
      s.mx += (s.px - s.mx) * 0.055; // inertial pointer
      s.my += (s.py - s.my) * 0.055;
      s.lens += (s.lensT - s.lens) * 0.05;
      draw();
      raf = requestAnimationFrame(frame);
    };

    sec.addEventListener("pointermove", pointer, { passive: true });
    sec.addEventListener("touchmove", pointer, { passive: true });
    sec.addEventListener("pointerleave", leave, { passive: true });
    addEventListener("resize", resize, { passive: true });
    scheme.addEventListener("change", resize); // redraws, and rebuilds the gradient

    resize();
    readScroll();
    s.sx = s.scroll;

    let observer: IntersectionObserver | undefined;
    if (reduced) {
      draw(); // static composition, no loop
    } else {
      observer = new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) {
          running = true;
          raf = requestAnimationFrame(frame);
        } else if (!e.isIntersecting) {
          running = false;
        }
      }, { threshold: 0 });
      observer.observe(sec);
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      sec.removeEventListener("pointermove", pointer);
      sec.removeEventListener("touchmove", pointer);
      sec.removeEventListener("pointerleave", leave);
      removeEventListener("resize", resize);
      scheme.removeEventListener("change", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      class="absolute top-0 left-0 z-0 block w-full h-full"
    />
  );
}
