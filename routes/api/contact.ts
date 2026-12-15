import type { Context } from "fresh";
import { confirmationEmail, escapeHtml } from "../../utils/emails.ts";
import { resendEmail } from "../../utils/resend.ts";

export interface FormFields {
  "g-recaptcha-response": string;
  email: string;
  name: string;
  message: string;
}

interface CaptchaResponse {
  success: boolean;
  hostname: string;
  score: number;
  action: string;
  "error-codes"?: string[];
}

const HOSTNAMES = ["jakesportfolio.dev", "www.jakesportfolio.dev", "localhost"];
const LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const clean = (v: unknown) =>
  typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim() : undefined;

/** Returns the cleaned fields, or a reason the request is invalid. */
export function validate(data: unknown): FormFields | string {
  if (!data || typeof data !== "object") return "Invalid request";
  const raw = data as Record<string, unknown>;
  const name = clean(raw.name);
  const email = clean(raw.email);
  const message = clean(raw.message);
  const token = clean(raw["g-recaptcha-response"]);
  if (name === undefined || email === undefined || message === undefined || !token) {
    return "Invalid request";
  }
  if (!message) return "Message is required";
  if (message.length > 1000) return "Message is too long";
  if (email.length > 254 || !/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email)) {
    return "Enter a valid email address";
  }
  if (name.length > 100) return "Name is too long";
  // deno-lint-ignore no-control-regex
  if (/[\x00-\x1f\x7f]/.test(name)) return "Name has invalid characters";
  // The name is echoed in the confirmation, sent to an address the sender chose.
  if (/:\/\/|www\.|@|\.[a-z]{2,}/i.test(name)) {
    return "Please remove links from your name";
  }
  return { name, email, message, "g-recaptcha-response": token };
}

async function verifyCaptcha(token: string): Promise<boolean> {
  const resp = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    body: new URLSearchParams({
      secret: Deno.env.get("CAPTCHA_SECRET_KEY") ?? "",
      response: token,
    }),
  });
  const r = (await resp.json()) as CaptchaResponse;
  const ok = r.success === true && r.action === "submit" &&
    typeof r.score === "number" && r.score >= 0.5 &&
    HOSTNAMES.includes(r.hostname);
  if (!ok) console.error("captcha rejected", JSON.stringify(r));
  return ok;
}

// ponytail: per-instance and resets on restart, so on Deno Deploy it only slows abuse.
// Move to a shared store (Deno KV, Redis) if abuse gets past it.
const sends = new Map<string, number[]>();

function rateLimited(ip: string, now = Date.now()): boolean {
  for (const [key, times] of sends) {
    const live = times.filter((t) => now - t < WINDOW_MS);
    if (live.length) sends.set(key, live);
    else sends.delete(key);
  }
  return (sends.get(ip)?.length ?? 0) >= LIMIT;
}

/** For tests. */
export const resetRateLimit = () => sends.clear();

async function sendEmail({ name, email, message }: FormFields) {
  const from = Deno.env.get("FROM_EMAIL") as string;
  const inquiry = await resendEmail({
    from,
    to: [Deno.env.get("TO_EMAIL") as string],
    reply_to: email,
    subject: `Inquiry from ${name} on jakesportfolio.dev`,
    html: `${escapeHtml(message).replace(/\n/g, "<br>")}<br><br>name: ${
      escapeHtml(name)
    }<br><br>email: ${escapeHtml(email)}`,
  });
  if (!inquiry.ok) {
    console.error("inquiry failed", inquiry.status, await inquiry.text());
    throw new Error("inquiry not sent");
  }

  try {
    const confirmation = await resendEmail({
      from,
      to: [email],
      subject: `Confirmation from jakesportfolio.dev`,
      html: confirmationEmail(name),
    });
    if (!confirmation.ok) {
      console.error(
        "confirmation failed",
        confirmation.status,
        await confirmation.text(),
      );
    }
  } catch (err) {
    console.error("confirmation failed", err);
  }
}

export const handler = {
  async POST(ctx: Context<unknown>) {
    let body: unknown;
    try {
      body = await ctx.req.json();
    } catch {
      return json({ message: "Invalid request" }, 400);
    }
    const fields = validate(body);
    if (typeof fields === "string") return json({ message: fields }, 400);

    const ip = (ctx.info.remoteAddr as Deno.NetAddr).hostname;
    if (rateLimited(ip)) {
      return json({ message: "Too many messages, try again later" }, 429);
    }

    try {
      if (!(await verifyCaptcha(fields["g-recaptcha-response"]))) {
        return json({ message: "Captcha failed, please try again" }, 400);
      }
      sends.set(ip, [...(sends.get(ip) ?? []), Date.now()]);
      if (Deno.env.get("DENO_ENV") !== "develop") await sendEmail(fields);
      return json({ message: "ok" });
    } catch (err) {
      console.error(err);
      return json({ message: "error" }, 500);
    }
  },
};
