import type { Context } from "fresh";
import { handler, resetRateLimit, validate } from "./contact.ts";

Deno.env.set("CAPTCHA_SECRET_KEY", "test-secret");
Deno.env.set("RESEND_KEY", "test-key");
Deno.env.set("FROM_EMAIL", "DO_NOT_REPLY <robot@jakesportfolio.dev>");
Deno.env.set("TO_EMAIL", "jake@jakesportfolio.dev");
Deno.env.delete("DENO_ENV");

const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(msg);
};

type Sent = { url: string; body: string };
const captchaOk = { success: true, action: "submit", score: 0.9, hostname: "jakesportfolio.dev" };

/** Stubs fetch: captcha answers `captcha`, Resend answers with `resend(n)` for the nth email. */
function stub(captcha: object = captchaOk, resend = (_n: number) => 200) {
  const sent: Sent[] = [];
  globalThis.fetch = (input, init) => {
    const url = String(input);
    const body = String(init?.body ?? "");
    sent.push({ url, body });
    if (url.includes("recaptcha")) return Promise.resolve(Response.json(captcha));
    const n = sent.filter((s) => s.url.includes("resend")).length;
    const status = resend(n);
    if (status === 0) return Promise.reject(new Error("network"));
    return Promise.resolve(Response.json({}, { status }));
  };
  return sent;
}

const good = {
  name: "J.R. Smith",
  email: "jr@example.com",
  message: "Hi\r\nline two",
  "g-recaptcha-response": "token",
};

function post(body: unknown, ip = "1.2.3.4") {
  const req = new Request("http://localhost/api/contact", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const ctx = { req, info: { remoteAddr: { hostname: ip } } } as unknown as Context<unknown>;
  return handler.POST(ctx);
}

Deno.test("bad input gets 400 without calling anything", async () => {
  resetRateLimit();
  const sent = stub();
  for (
    const body of [
      "not json",
      { ...good, message: "  " },
      { ...good, message: "x".repeat(1001) },
      { ...good, email: "" },
      { ...good, email: "a@b.com, c@d.com" },
      { ...good, name: 5 },
      { ...good, name: "evil.com" },
      { ...good, name: "see https://x" },
    ]
  ) {
    const res = await post(body);
    assert(res.status === 400, `expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
  }
  assert(sent.length === 0, "nothing should be fetched");
});

Deno.test("names: J.R. Smith passes, evil.com does not", () => {
  assert(typeof validate(good) === "object", "J.R. Smith rejected");
  assert(typeof validate({ ...good, name: "evil.com" }) === "string", "evil.com accepted");
});

Deno.test("bad captcha gets 400 and sends nothing", async () => {
  for (
    const captcha of [
      { ...captchaOk, success: false },
      { ...captchaOk, score: 0.3 },
      { ...captchaOk, action: "login" },
      { ...captchaOk, hostname: "evil.example" },
      { success: true },
    ]
  ) {
    resetRateLimit();
    const sent = stub(captcha);
    const res = await post(good);
    assert(res.status === 400, `expected 400 for ${JSON.stringify(captcha)}`);
    assert(!sent.some((s) => s.url.includes("resend")), "email sent on bad captcha");
    assert(!sent[0].url.includes("test-secret"), "secret in URL");
  }
});

Deno.test("sixth send in an hour gets 429", async () => {
  resetRateLimit();
  stub();
  for (let i = 0; i < 5; i++) {
    assert((await post(good)).status === 200, `send ${i + 1} failed`);
  }
  assert((await post(good)).status === 429, "not rate limited");
  assert((await post(good, "5.6.7.8")).status === 200, "other IP limited");
});

Deno.test("failed confirmation still returns 200", async () => {
  for (const code of [500, 0]) {
    resetRateLimit();
    stub(captchaOk, (n) => (n === 1 ? 200 : code));
    const res = await post(good);
    assert(res.status === 200, `got ${res.status} when confirmation gave ${code}`);
  }
});

Deno.test("failed inquiry returns 500", async () => {
  resetRateLimit();
  stub(captchaOk, () => 500);
  assert((await post(good)).status === 500, "expected 500");
});

Deno.test("inquiry has reply-to and keeps line breaks", async () => {
  resetRateLimit();
  const sent = stub();
  await post(good);
  const inquiry = JSON.parse(sent.find((s) => s.url.includes("resend"))!.body);
  assert(inquiry.reply_to === "jr@example.com", "no reply_to");
  assert(inquiry.html.startsWith("Hi<br>line two"), `html was ${inquiry.html}`);
});
