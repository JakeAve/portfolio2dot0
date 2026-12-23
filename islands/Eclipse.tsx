import { useEffect, useRef, useState } from "preact/hooks";
import {
  createScene,
  END,
  type Frame,
  SKILLS,
  smooth,
  STOPS,
} from "../utils/eclipse/scene.ts";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * "Who I am": the moon crosses the sun, the skills turn around it, and the
 * disc opens onto the projects section, which overlaps this one's last screen.
 */
export default function Eclipse() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  // Without WebGL the section is one plain screen with the skills as a list.
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    if (plain) return;
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const copy = copyRef.current!;
    const hint = hintRef.current!;
    // The page scrolls inside <main>, not the window.
    const scroller = section.closest("main")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const scheme = matchMedia("(prefers-color-scheme: dark)");

    let draw: ((f: Frame) => void) | undefined;
    let raf = 0;
    let visible = false;
    let stopped = false;
    let last = 0;
    let t = 0;
    let p = NaN;
    let maxDpr = 2;
    let slow = 0;

    const render = (at: number) => {
      const box = copy.getBoundingClientRect();
      const origin = canvas.getBoundingClientRect();
      draw?.({
        w: canvas.clientWidth,
        h: canvas.clientHeight,
        dpr: Math.min(devicePixelRatio || 1, maxDpr),
        p: at,
        t,
        dark: scheme.matches,
        copy: {
          x: box.left - origin.left,
          y: box.top - origin.top,
          w: box.width,
          h: box.height,
        },
      });
    };

    const frame = (now: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0;
      const gap = last ? now - last : 16;
      last = now;
      // Drop resolution on devices that can't keep up. Not below 1.5: a phone
      // saving power caps at 30 fps and looks the same from here.
      slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 20 && maxDpr > 1.5) {
        maxDpr = 1.5;
        slow = 0;
      }
      const dt = Math.min(.05, gap / 1000);
      const to = -section.getBoundingClientRect().top / scroller.clientHeight;
      const still = reduced.matches;
      p = still || !(Math.abs(to - p) < 1.6)
        ? to
        : p + (to - p) * (1 - Math.exp(-dt * 11));
      if (Math.abs(to - p) < .0004) p = to;
      if (!still) t += dt;

      // With reduced motion, each stop is a still picture that fades.
      const shown = still ? clamp(Math.round(p), 0, STOPS - 1) : p;
      if (p < END) render(shown);
      canvas.style.opacity = String(
        still ? 1 - smooth(.2, .5, Math.abs(clamp(p, 0, END) - shown)) : 1,
      );
      // What the canvas fades to; pale yellow would flash between dark stops.
      stage.style.backgroundColor = still && p > .5
        ? "var(--color-gray-900)"
        : "";
      const text = 1 - smooth(.1, .42, p);
      copy.style.opacity = String(text);
      copy.style.visibility = text ? "visible" : "hidden";
      hint.style.opacity = p < STOPS - .5 && Math.abs(p - Math.round(p)) < .1
        ? "1"
        : "0";
      hint.style.color = p < .5 ? "" : "var(--color-cream)";
      // Hand over to the projects section underneath.
      const cover = 1 - smooth(END - .16, END - .01, p);
      stage.style.opacity = String(cover);
      stage.style.visibility = cover ? "visible" : "hidden";
    };
    // Runs even with nothing to draw, so the stage always clears the way.
    const wake = () => {
      if (visible && !raf) {
        last = 0;
        p = NaN; // start where the scroll is, not where it was
        raf = requestAnimationFrame(frame);
      }
    };

    const setup = () => {
      try {
        draw = createScene(canvas);
        // Touch every phase once now, so nothing stutters mid-scroll.
        for (const at of [.8, 1, 3, 5.5, 0]) render(at);
      } catch (err) {
        console.error(err);
        setPlain(true);
      }
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      draw = undefined;
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", setup);

    // The names are drawn into a texture, so their font has to be ready.
    Promise.race([
      document.fonts.load('40px "Josefin Sans"'),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {}).then(() => !stopped && setup());

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(section);

    return () => {
      stopped = true;
      visible = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", setup);
    };
  }, [plain]);

  return (
    <section
      ref={sectionRef}
      class="relative z-10 text-ink dark:text-cream pointer-events-none"
      // One extra screen: the projects section slides under it.
      style={{ height: plain ? "auto" : `${(STOPS + 1) * 100}vh` }}
    >
      {!plain && Array.from({ length: STOPS }, (_, k) => (
        <div
          aria-hidden="true"
          class="absolute left-0 w-full h-screen"
          style={{ top: `${k * 100}vh`, scrollSnapAlign: "start" }}
        />
      ))}
      <div
        ref={stageRef}
        class={"bg-yellow-200 dark:bg-yellow-900 " +
          (plain
            ? "full-height-sec px-9 py-20 mb-[100vh]"
            : "sticky top-0 h-screen overflow-hidden")}
      >
        {!plain && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            class="absolute inset-0 w-full h-full"
          />
        )}
        <div
          ref={copyRef}
          class={"pointer-events-auto " + (plain
            ? "max-w-screen-md"
            : "absolute inset-x-9 top-16 landscape:right-auto landscape:left-[5vw] landscape:top-1/2 landscape:-translate-y-1/2 landscape:w-[clamp(17rem,29vw,26rem)] portrait:max-w-xl")}
        >
          <h2
            id="who_i_am"
            class="font-deco leading-tight text-[clamp(2.5rem,4.7vw,4.75rem)]"
          >
            Who I am
          </h2>
          <span aria-hidden="true" class="deco-rule" />
          <p class="text-[clamp(1.0625rem,1.35vw,1.25rem)] leading-relaxed">
            I'm an AI engineer building LLM and agent infrastructure: MCP
            servers, agent SDKs, and LLM observability. Behind that are 8+ years
            scaling Node.js and TypeScript services. I work in these
            technologies:
          </p>
        </div>
        {/* The canvas draws these; this list is for screen readers and search. */}
        <ul
          class={plain
            ? "flex flex-wrap gap-x-6 gap-y-2 mt-6 max-w-screen-md text-xl"
            : "sr-only"}
        >
          {SKILLS.map((s) => <li key={s}>{s}</li>)}
        </ul>
        {!plain && (
          <p
            ref={hintRef}
            aria-hidden="true"
            class="absolute bottom-12 right-14 text-lg tracking-widest font-techno transition-opacity"
          >
            SCROLL{" "}
            <span class="inline-block animate-bounce motion-reduce:animate-none">
              ↓
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
