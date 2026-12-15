import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";

interface ContactFormProps {
  captchaSiteKey: string;
}

type Phase = "idle" | "sending" | "sealing" | "done";
type Failure = { text: string } | { mailto: string };
type Errors = { email?: string; message?: string };

const MIN_SEND_MS = 1500; // so a fast reply doesn't flash
const EMAIL = "jake@jakesportfolio.dev";
const STEP = 10;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Stepped deco outline, inset by i, corner step s.
const step = (w: number, h: number, i: number, s: number) =>
  `M${i + 2 * s} ${i}H${w - i - 2 * s}V${i + s}H${w - i - s}V${i + 2 * s}H${w - i}` +
  `V${h - i - 2 * s}H${w - i - s}V${h - i - s}H${w - i - 2 * s}V${h - i}H${i + 2 * s}` +
  `V${h - i - s}H${i + s}V${h - i - 2 * s}H${i}V${i + 2 * s}H${i + s}V${i + s}H${i + 2 * s}Z`;

// Same hypotrochoid as Linework.tsx and the email art.
function hypo(R: number, lobes: number, turns: number) {
  const r = R / lobes, k = lobes - 1 + 1 / turns, n = 200 * turns;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2 * turns;
    const x = (R - r) * Math.cos(a) + r * Math.cos(a * k);
    const y = (R - r) * Math.sin(a) - r * Math.sin(a * k);
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}
const ROS_OUTER = hypo(80, 12, 14);
const ROS_INNER = hypo(56, 7, 16);
const RAYS = Array.from({ length: 48 }, (_, i) => {
  const a = i / 48 * Math.PI * 2, o = i % 2 ? 96 : 112;
  return `M${(84 * Math.cos(a)).toFixed(1)} ${(84 * Math.sin(a)).toFixed(1)}` +
    `L${(o * Math.cos(a)).toFixed(1)} ${(o * Math.sin(a)).toFixed(1)}`;
}).join("");

export default function ContactForm({ captchaSiteKey }: ContactFormProps) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [phase, setPhase] = useState<Phase>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [left, setLeft] = useState(1000);
  const [live, setLive] = useState("");
  const [intro, setIntro] = useState<"" | "pending" | "enter">("");

  // frame geometry follows the card, including while its height eases
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setSize({ w: el.clientWidth, h: el.clientHeight })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // entrance once the card is on screen (SSR and no-JS stay visible)
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setIntro("pending");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setIntro("enter");
      io.disconnect();
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // ease the card's height between form and confirmation
  const morph = (change: () => void) => {
    const el = body.current!;
    const before = el.offsetHeight;
    el.style.height = "";
    change();
    // the change commits on the next render, so measure after it
    requestAnimationFrame(() => {
      const after = el.offsetHeight;
      el.style.height = before + "px";
      el.offsetHeight;
      el.style.height = after + "px";
      setTimeout(() => el.style.height = "", 1200);
    });
  };

  const captcha = async () => {
    // @ts-ignore google's script
    for (let i = 0; i < 100 && !globalThis.grecaptcha?.ready; i++) {
      await wait(50);
    }
    return await new Promise<string>((res, rej) => {
      // @ts-ignore google's script
      const g = globalThis.grecaptcha;
      if (!g) return rej(new Error("captcha unavailable"));
      g.ready(() =>
        g.execute(captchaSiteKey, { action: "submit" }).then(res, rej)
      );
    });
  };

  const fail = (f: Failure) => {
    setFailure(f);
    setPhase("idle");
    setLive("text" in f ? f.text : `Not delivered. You can email ${EMAIL}.`);
  };

  const submit = async (e: JSX.TargetedEvent<HTMLFormElement, Event>) => {
    e.preventDefault();
    if (phase !== "idle") return;
    const f = form.current!;
    const fd = new FormData(f);
    const name = String(fd.get("name") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const message = String(fd.get("message") ?? "").trim();

    const next: Errors = {};
    if (!email) next.email = "Add your email so Jake can answer.";
    else if (!(f.elements.namedItem("email") as HTMLInputElement).validity.valid) {
      next.email = "That address looks off. Check it.";
    }
    if (!message) {
      next.message = "Write something first. The robot won't deliver silence.";
    }
    setErrors(next);
    if (next.email || next.message) {
      (f.elements.namedItem(next.email ? "email" : "message") as HTMLElement)
        .focus();
      return;
    }

    setFailure(null);
    setPhase("sending");
    setLive("Sending your message.");
    const started = Date.now();
    const mailto = `mailto:${EMAIL}?subject=${
      encodeURIComponent(`Inquiry from ${name || "the site"}`)
    }&body=${encodeURIComponent(message)}`;

    let status = 0, text = "";
    try {
      const token = await captcha();
      const resp = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(15000), // a stalled request must reach the failure path
        body: JSON.stringify({
          name,
          email,
          message,
          "g-recaptcha-response": token,
        }),
      });
      status = resp.status;
      text = (await resp.json().catch(() => ({})))?.message ?? "";
    } catch (err) {
      console.error(err);
    }
    await wait(Math.max(0, MIN_SEND_MS - (Date.now() - started)));

    if (status >= 200 && status < 300) {
      setPhase("sealing");
      await wait(600);
      morph(() => setPhase("done"));
      setLive("Delivered. Jake will write back.");
    } else if ((status === 400 || status === 429) && text) {
      fail({ text });
    } else {
      fail({ mailto });
    }
  };

  const again = () => {
    form.current?.reset();
    setLeft(1000);
    setErrors({});
    setFailure(null);
    setLive("");
    morph(() => setPhase("idle"));
  };

  // focus the confirmation once it is shown
  useEffect(() => {
    if (phase === "done") done.current?.focus({ preventScroll: true });
  }, [phase]);

  const { w, h } = size;
  const c = w / 2;
  const sent = phase === "sealing" || phase === "done";
  const field = (id: keyof Errors) => ({
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `contact-${id}-err` : undefined,
  });

  return (
    <div
      ref={root}
      data-pending={intro === "pending" ? "" : undefined}
      class={`contact ${w > 0 ? "framed" : ""} ${intro === "enter" ? "enter" : ""} ${
        phase === "sending" ? "sending" : ""
      } ${sent ? "sent" : ""}`}
    >
      <svg class="contact-frame" aria-hidden="true">
        {w > 0 && (
          <>
            <path class="fill" d={step(w, h, 0, STEP)} />
            <path class="inner" pathLength={1} d={step(w, h, 7, STEP)} />
            <path
              class="trace"
              pathLength={1}
              d={`M${c} ${h}H${2 * STEP}V${h - STEP}H${STEP}V${h - 2 * STEP}H0V${
                2 * STEP
              }H${STEP}V${STEP}H${2 * STEP}V0H${c}`}
            />
            <path
              class="trace"
              pathLength={1}
              d={`M${c} ${h}H${w - 2 * STEP}V${h - STEP}H${w - STEP}V${
                h - 2 * STEP
              }H${w}V${2 * STEP}H${w - STEP}V${STEP}H${w - 2 * STEP}V0H${c}`}
            />
            <path class="gem" d={`M${c} -7l7 7-7 7-7-7Z`} />
            <path class="gem" d={`M${c} ${h - 7}l7 7-7 7-7-7Z`} />
          </>
        )}
      </svg>
      <div class="contact-body" ref={body}>
        <h2 id="lets_link_up">Let's link up</h2>
        <div class="contact-rule" aria-hidden="true">
          <i></i>
        </div>

        <form
          ref={form}
          onSubmit={submit}
          noValidate
          hidden={phase === "done"}
          aria-labelledby="lets_link_up"
        >
          <p class="contact-lede" style="--i:0">
            Reach out to me, let me know about your idea, and how to contact you
            (I won't spam you).
          </p>
          {failure && (
            <p class="contact-notice" style="--i:0">
              {"text" in failure ? failure.text : (
                <>
                  The robot dropped it. Your words are still here. Try again, or
                  email <a href={failure.mailto}>{EMAIL}</a>.
                </>
              )}
            </p>
          )}
          <div class="contact-field" style="--i:1">
            <label for="contact-name">
              Name <small>optional</small>
            </label>
            <input
              id="contact-name"
              name="name"
              autocomplete="name"
              maxLength={100}
            />
            <span class="contact-line"></span>
          </div>
          <div class={`contact-field ${errors.email ? "bad" : ""}`} style="--i:2">
            <label for="contact-email">Email</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autocomplete="email"
              aria-required="true"
              {...field("email")}
            />
            <span class="contact-line"></span>
            {errors.email && (
              <p class="contact-err" id="contact-email-err">{errors.email}</p>
            )}
          </div>
          <div
            class={`contact-field ${errors.message ? "bad" : ""}`}
            style="--i:3"
          >
            <label for="contact-message">
              Message
              {left <= 200 && <small>{left} left</small>}
            </label>
            <textarea
              id="contact-message"
              name="message"
              maxLength={1000}
              aria-required="true"
              onInput={(e) =>
                setLeft(1000 - (e.currentTarget as HTMLTextAreaElement)
                  .value.length)}
              {...field("message")}
            />
            <span class="contact-line"></span>
            {errors.message && (
              <p class="contact-err" id="contact-message-err">
                {errors.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            class="contact-send"
            style="--i:4"
            aria-disabled={phase !== "idle"}
          >
            {phase === "idle" ? "Send" : "Sending"}
          </button>
        </form>

        <div
          class={`contact-sealed ${phase === "done" ? "show" : ""}`}
          hidden={phase !== "done"}
        >
          <svg viewBox="-100 -100 200 200" aria-hidden="true">
            <path class="rays" d={RAYS} />
            <path class="ros" pathLength={1} d={ROS_OUTER} />
            <path class="ros" pathLength={1} d={ROS_INNER} />
            <path class="gem-center" d="M0-11 11 0 0 11-11 0Z" />
          </svg>
          <h3 tabIndex={-1} ref={done}>Delivered to the overlord.</h3>
          <p>Jake will write back. The mail robot is sending you a receipt.</p>
          <button type="button" class="contact-again" onClick={again}>
            Send another
          </button>
        </div>

        <p class="contact-fine">
          This site is protected by reCAPTCHA and the Google{" "}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener"
          >
            Privacy Policy
          </a>{" "}
          and{" "}
          <a
            href="https://policies.google.com/terms"
            target="_blank"
            rel="noopener"
          >
            Terms of Service
          </a>{" "}
          apply.
        </p>
      </div>
      <div class="contact-sr" role="status" aria-live="polite">{live}</div>
    </div>
  );
}
