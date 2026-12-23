import { useEffect, useRef, useState } from "preact/hooks";
import Spaceship from "./Spaceship.tsx";

interface Project {
  name: string;
  desc: string;
  href: string;
  host: string;
  srcName: string;
  tint: string;
  /** A `${srcName}-dark-*.webp` set exists, used when the OS is in dark mode */
  hasDark?: boolean;
}

const PROJECTS: Project[] = [
  {
    name: "SchoolAI",
    desc: "AI spaces for classrooms, where teachers guide how students use AI.",
    href: "https://app.schoolai.com/",
    host: "schoolai.com",
    srcName: "/portfolio-screenshots/schoolai",
    tint: "#312e81",
  },
  {
    name: "Wynkyn",
    desc:
      "A writing app that typesets your manuscript into book pages as you type.",
    href: "https://jakeave.github.io/wynkyn/",
    host: "Wynkyn",
    srcName: "/portfolio-screenshots/wynkyn",
    tint: "#78350f",
    hasDark: true,
  },
  {
    name: "Solar System Generator",
    desc: "Procedural star systems you can fly around, built with Three.js.",
    href: "https://jakeave.github.io/star-system-generator/",
    host: "the demo",
    srcName: "/portfolio-screenshots/solar-system-generator",
    tint: "#0f172a",
  },
  {
    name: "Evercast",
    desc: "Real-time streaming and video calls for film and TV editing rooms.",
    href: "https://www.evercast.us/",
    host: "evercast.us",
    srcName: "/portfolio-screenshots/evercast-small",
    tint: "#7c2d12",
  },
  {
    name: "ComeUntoChrist.org",
    desc: "Outreach site for The Church of Jesus Christ of Latter-day Saints.",
    href: "https://www.churchofjesuschrist.org/comeuntochrist",
    host: "the site",
    srcName: "/portfolio-screenshots/comeuntochrist",
    tint: "#134e4a",
  },
  {
    name: "Young Living Knowledge Base",
    desc: "Help center for Young Living customers and members.",
    href: "https://www.youngliving.com/",
    host: "youngliving.com",
    srcName: "/portfolio-screenshots/ylknowledgebase-medium",
    tint: "#14532d",
  },
  {
    name: "Consulate of Spain",
    desc: "The Consulate General of Spain in Los Angeles website.",
    href:
      "https://www.exteriores.gob.es/Consulados/losangeles/en/Paginas/index.aspx",
    host: "exteriores.gob.es",
    srcName: "/portfolio-screenshots/consulate",
    tint: "#7f1d1d",
  },
  {
    name: "Synthima Password",
    desc: "A password generator that rebuilds the same password from a phrase.",
    href: "https://synthima-web.jakeave.deno.net/",
    host: "the app",
    srcName: "/portfolio-screenshots/password-generator",
    tint: "#1e3a8a",
  },
  {
    name: "P2P Message",
    desc: "Browser-to-browser messaging with no server in the middle.",
    href: "https://p2p-message.jakeave.deno.net/",
    host: "the app",
    srcName: "/portfolio-screenshots/p2p-message",
    tint: "#164e63",
  },
  {
    name: "Book of Mormon Compare",
    desc: "Compare editions of the Book of Mormon side by side.",
    href: "https://bofm.scripturecompare.org/witnesses/1?v1=pm&v2=2013",
    host: "the site",
    srcName: "/portfolio-screenshots/book-of-mormon-compare",
    tint: "#3f2a14",
  },
  {
    name: "Text Compare",
    desc: "Diff any two texts and see every change highlighted.",
    href: "https://scripturecompare.org/",
    host: "scripturecompare.org",
    srcName: "/portfolio-screenshots/text-compare",
    tint: "#1f2937",
  },
  {
    name: "Teh Bots News",
    desc: "A news site written by bots.",
    href: "https://tehbots.news/",
    host: "tehbots.news",
    srcName: "/portfolio-screenshots/tehbotsnews",
    tint: "#4c1d95",
  },
  {
    name: "GL Link",
    desc: "Short, shareable links into the Gospel Library.",
    href: "https://gospellibrary.link/",
    host: "gospellibrary.link",
    srcName: "/portfolio-screenshots/gl-link",
    tint: "#0c4a6e",
  },
  {
    name: "Real Time Strategies",
    desc: "Site for a real-time strategy game studio.",
    href: "https://www.spacetime.gg/",
    host: "spacetime.gg",
    srcName: "/portfolio-screenshots/realtimestrat",
    tint: "#18181b",
  },
  {
    name: "Rush Restoration",
    desc: "Website preview for a restoration company.",
    href: "https://jakeave.github.io/rush-restoration-preview/",
    host: "the preview",
    srcName: "/portfolio-screenshots/rush-restoration-small",
    tint: "#7c2d12",
  },
  {
    name: "Mezmorizer",
    desc: "An app for memorizing scripture and text, a word at a time.",
    href: "https://mezmorizer.deno.dev/",
    host: "the app",
    srcName: "/portfolio-screenshots/mezmorizer",
    tint: "#365314",
  },
  {
    name: "Jake's Blog",
    desc: "Where I write about what I'm building.",
    href: "https://blog.jakesportfolio.dev/",
    host: "the blog",
    srcName: "/portfolio-screenshots/blog",
    tint: "#111827",
  },
  {
    name: "Bingasaurus",
    desc: "A bingo card generator.",
    href: "https://github.com/JakeAve/bingasaurus",
    host: "GitHub",
    srcName: "/portfolio-screenshots/bingasaurus",
    tint: "#14532d",
  },
  {
    name: "Tic-tac-toe",
    desc: "Tic-tac-toe in the browser.",
    href: "https://jakeave.github.io/tic-tac-toe/",
    host: "the game",
    srcName: "/portfolio-screenshots/tic-tac-toe",
    tint: "#1e1b4b",
  },
];

// The first few warp past; the rest open in a dialog from the last stop.
const FEATURED = PROJECTS.slice(0, 3);
const MORE = PROJECTS.slice(3);

// Fixed seed so every visit gets the same stars.
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STARS = Array.from({ length: 90 }, () => ({
  a: rand() * Math.PI * 2,
  r: rand(),
  z0: rand() * 3000,
  gold: rand() < 0.15,
}));

const PERSPECTIVE = 900;

// One scroll stop for the intro, one per project, one for the "more" list.
const STOPS = FEATURED.length + 2;

/** Where stop `k` sits when the scroll is at stop `p` (fractional). */
export function place(k: number, p: number, reduced: boolean) {
  const d = p - k;
  const a = Math.abs(d);
  let z = 0;
  let o;
  if (reduced) {
    o = 1 - Math.max(0, a - 0.2) / 0.3;
  } else {
    // Hold still near the stop, then fly in from far away or past the camera.
    z = a <= 0.2 ? 0 : Math.sign(d) * (a - 0.2) / 0.8 * 1600;
    o = d <= 0
      ? 1 - Math.max(0, -d - 0.2) / 0.6
      : 1 - Math.max(0, d - 0.2) / 0.35;
  }
  o = Math.max(0, Math.min(1, o));
  return {
    transform: `translate(-50%, -50%) translate3d(0, 0, ${z.toFixed(1)}px)`,
    opacity: o,
    zIndex: 100 + Math.round(d * 10),
    pointerEvents: a < 0.35 ? "auto" : "none",
    // Without this the browser redraws the whole card at every new zoom level.
    willChange: "transform",
  } as const;
}

/**
 * Draw every star on one canvas (90 elements with their own 3D transforms are
 * slow to composite). `len` is the streak length in px before perspective.
 */
function drawStars(
  cv: HTMLCanvasElement,
  p: number,
  len: number,
  reduced: boolean,
) {
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  const dpr = devicePixelRatio || 1;
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (cv.width !== pw) cv.width = pw;
  if (cv.height !== ph) cv.height = ph;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = "round";
  const css = getComputedStyle(cv);
  const gold = css.getPropertyValue("--color-yellow-300");
  const gray = css.getPropertyValue("--color-gray-200");
  const R = Math.max(w, h);
  for (const s of STARS) {
    const z = reduced
      ? s.z0 - 2400
      : ((s.z0 + Math.max(0, p) * 1400) % 3000) - 2400;
    const scale = PERSPECTIVE / (PERSPECTIVE - z);
    const dist = 40 + s.r * R * 0.9;
    const cos = Math.cos(s.a);
    const sin = Math.sin(s.a);
    const x = w / 2 + (1 + cos * dist) * scale;
    const y = h / 2 + (len / 2 + sin * dist) * scale;
    // The round caps add the rest. Never 0: canvas skips zero-length lines.
    const half = Math.max(0.01, (len / 2 - 1) * scale);
    ctx.globalAlpha = Math.min(1, (z + 2400) / 500) * 0.9;
    ctx.strokeStyle = s.gold ? gold : gray;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(x - cos * half, y - sin * half);
    ctx.lineTo(x + cos * half, y + sin * half);
    ctx.stroke();
  }
}

const srcSet = (name: string) => `${name}-md.webp 480w, ${name}-lg.webp 800w`;

const CARD =
  "grid w-[calc(100vw-2rem)] md:w-[min(1120px,84vw)] md:grid-cols-[1.4fr_1fr] overflow-hidden rounded-3xl border border-yellow-300/35 bg-gray-900 text-gray-100";

function CardBody(
  { pr, counter, titleId }: { pr: Project; counter?: string; titleId?: string },
) {
  return (
    <>
      <div
        class="flex items-center p-3.5 md:p-7"
        style={{ background: pr.tint }}
      >
        <picture class="w-full">
          {pr.hasDark && (
            <source
              media="(prefers-color-scheme: dark)"
              srcSet={srcSet(`${pr.srcName}-dark`)}
              sizes="(max-width: 768px) 90vw, 680px"
            />
          )}
          <img
            srcSet={srcSet(pr.srcName)}
            sizes="(max-width: 768px) 90vw, 680px"
            src={`${pr.srcName}-lg.webp`}
            alt={`${pr.name} screenshot`}
            class="block w-full rounded-xl aspect-[16/10] object-cover object-top"
          />
        </picture>
      </div>
      <div class="flex flex-col justify-center gap-3 px-5 pt-1.5 pb-5 md:p-9 min-w-0">
        {counter && (
          <span class="text-xl tracking-widest text-yellow-300 font-techno">
            {counter}
          </span>
        )}
        <h3 id={titleId} class="text-4xl md:text-6xl leading-none font-techno">
          {pr.name}
        </h3>
        <p class="text-gray-300 md:text-xl">{pr.desc}</p>
        <a
          href={pr.href}
          target="_blank"
          rel="noopener"
          class="self-start inline-flex items-center gap-2 px-5 mt-1 font-bold text-gray-900 bg-yellow-300 rounded-full min-h-11 hover:bg-yellow-200"
        >
          Visit {pr.host}
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M7 17 17 7" />
            <path d="M8 7h9v9" />
          </svg>
        </a>
      </div>
    </>
  );
}

const ScrollArrow = () => (
  <span class="inline-block animate-bounce motion-reduce:animate-none">↓</span>
);

export default function Hyperspace() {
  const sectionRef = useRef<HTMLElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const scrollerRef = useRef<HTMLElement | null>(null);
  const [p, setP] = useState(0);
  const [reduced, setReduced] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState(MORE[0]);

  useEffect(() => {
    const sec = sectionRef.current!;
    // The page scrolls inside <main>, not the window.
    const scroller = sec.closest("main") as HTMLElement;
    scrollerRef.current = scroller;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");

    // Star streaks ease toward the scroll speed over 300ms, also after it stops.
    let starP = 0;
    let len = 2;
    let from = 2;
    let to = 2;
    let since = 0;
    let starRaf = 0;
    const stars = (target = to) => {
      cancelAnimationFrame(starRaf);
      const now = performance.now();
      const t = Math.min(1, (now - since) / 300);
      len = from + (to - from) * (1 - (1 - t) ** 1.7);
      if (target !== to) {
        from = len;
        to = target;
        since = now;
      }
      drawStars(starsRef.current!, starP, mq.matches ? 2 : len, mq.matches);
      if (now - since < 300) starRaf = requestAnimationFrame(() => stars());
    };

    const onMq = () => {
      setReduced(mq.matches);
      stars();
    };
    onMq();
    mq.addEventListener("change", onMq);

    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastTop = 0;
    const update = () => {
      raf = 0;
      const top = sec.getBoundingClientRect().top;
      const h = scroller.clientHeight;
      const p = -top / h;
      const v = Math.min(120, Math.abs(top - lastTop));
      lastTop = top;
      // Until -0.2 the eclipse still covers this section.
      if (p < -0.2 || p > STOPS + 0.5) return;
      setP(p);
      starP = p;
      stars(2 + Math.min(80, v * 0.9));
      clearTimeout(timer);
      timer = setTimeout(() => stars(2), 140);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      stars();
      onScroll();
    };
    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      mq.removeEventListener("change", onMq);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(starRaf);
      clearTimeout(timer);
    };
  }, []);

  // Tabbing to a hidden card warps to it.
  const goTo = (k: number) => {
    const scroller = scrollerRef.current;
    const sec = sectionRef.current;
    if (!scroller || !sec) return;
    const top = sec.getBoundingClientRect().top;
    scroller.scrollTo({
      top: scroller.scrollTop + top + k * scroller.clientHeight,
    });
  };

  const active = Math.round(p);
  const intro = place(0, p, reduced);
  const outro = place(STOPS - 1, p, reduced);

  return (
    <section
      ref={sectionRef}
      class="relative bg-gray-900 text-gray-100"
      style={{ height: `${STOPS * 100}vh` }}
    >
      {Array.from({ length: STOPS }, (_, k) => (
        <div
          aria-hidden="true"
          class="absolute left-0 w-full h-screen pointer-events-none"
          style={{ top: `${k * 100}vh`, scrollSnapAlign: "start" }}
        />
      ))}
      <div
        class="sticky top-0 h-screen overflow-hidden"
        style={{ perspective: `${PERSPECTIVE}px` }}
      >
        <canvas
          ref={starsRef}
          aria-hidden="true"
          class="absolute inset-0 w-full h-full pointer-events-none"
        />

        <Spaceship />

        <div
          class="absolute left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-3xl text-center pointer-events-none"
          style={{ ...intro, pointerEvents: "none" }}
        >
          <h2 id="what_i_do" class="text-8xl md:text-9xl font-techno">
            What I do
          </h2>
          <p class="mt-4 text-xl md:mt-6 md:text-3xl text-gray-300">
            I breathe life into your ideas. I've worked on projects ranging from
            video conferencing to games to commerce.
          </p>
          <p class="mt-8 text-2xl tracking-widest text-yellow-300 font-techno">
            KEEP SCROLLING <ScrollArrow />
          </p>
        </div>

        {FEATURED.map((pr, i) => (
          <article
            class={`absolute left-1/2 top-1/2 ${CARD}`}
            style={place(i + 1, p, reduced)}
            onFocusIn={() => goTo(i + 1)}
          >
            <CardBody
              pr={pr}
              counter={`${String(i + 1).padStart(2, "0")} / ${
                String(FEATURED.length).padStart(2, "0")
              }`}
            />
          </article>
        ))}

        <div
          class="absolute left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-3xl text-center"
          style={outro}
          onFocusIn={() => goTo(STOPS - 1)}
        >
          <h3 class="mb-5 text-4xl md:text-5xl font-techno">
            And more
          </h3>
          <ul class="flex flex-wrap justify-center gap-2.5">
            {MORE.map((pr) => (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setPreview(pr);
                    dialogRef.current?.showModal();
                  }}
                  class="inline-flex items-center px-4 border rounded-full min-h-11 border-white/25 bg-gray-900 hover:border-yellow-300"
                >
                  {pr.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <p
          aria-hidden="true"
          class="absolute bottom-6 right-6 text-lg tracking-widest text-yellow-300 font-techno pointer-events-none transition-opacity"
          style={{
            zIndex: 300,
            opacity: active >= 1 && active < STOPS &&
                Math.abs(p - active) < 0.2
              ? 1
              : 0,
          }}
        >
          SCROLL <ScrollArrow />
        </p>

        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-6 flex flex-col items-center gap-2.5 pointer-events-none"
          style={{ zIndex: 300 }}
        >
          <span class="h-6 text-xl tracking-widest text-yellow-300 font-techno">
            {active >= 1 && active <= FEATURED.length
              ? `${String(active).padStart(2, "0")} / ${
                String(FEATURED.length).padStart(2, "0")
              }`
              : ""}
          </span>
          <div class="flex gap-2">
            {FEATURED.map((_, i) => (
              <span
                class={"h-1 rounded-sm transition-all " +
                  (active === i + 1
                    ? "w-7 bg-yellow-300"
                    : "w-2.5 bg-white/30")}
              />
            ))}
          </div>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="preview-title"
        class="m-auto p-0 bg-transparent max-w-none max-h-dvh overflow-y-auto backdrop:bg-black/70"
        // Clicking the backdrop (the dialog itself, outside the card) closes it.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <article class={`relative ${CARD}`}>
          <CardBody pr={preview} titleId="preview-title" />
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
            class="absolute grid text-2xl leading-none text-white rounded-full top-2 right-2 size-11 place-items-center bg-gray-900/70 hover:text-yellow-300"
          >
            ×
          </button>
        </article>
      </dialog>
    </section>
  );
}
