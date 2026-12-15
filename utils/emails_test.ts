import { confirmationEmail } from "./emails.ts";

Deno.test("visitor name can't inject markup", () => {
  const html = confirmationEmail(`<a href="https://evil.example">x</a>`);
  if (html.includes('<a href="https://evil')) throw new Error("unescaped");
});
