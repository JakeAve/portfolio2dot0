// deno task email-preview          writes _email_preview/confirmation.html
// deno task email-preview --send   also sends it to TO_EMAIL, art inlined
import { confirmationEmail } from "../utils/emails.ts";
import { resendEmail } from "../utils/resend.ts";

const name = "Zelda Fitzgerald";

await Deno.mkdir("_email_preview", { recursive: true });
await Deno.writeTextFile(
  "_email_preview/confirmation.html",
  confirmationEmail(name, (file) => `../static/email/${file}.gif`),
);

if (Deno.args.includes("--send")) {
  // cid attachments, so this works before the art is deployed
  const attachments = await Promise.all(
    ["confirmation", "divider"].map(async (file) => ({
      filename: `${file}.gif`,
      content_id: file,
      content: (await Deno.readFile(`static/email/${file}.gif`)).toBase64(),
    })),
  );
  const res = await resendEmail({
    from: Deno.env.get("FROM_EMAIL")!,
    to: [Deno.env.get("TO_EMAIL")!],
    subject: "[design test] confirmation",
    html: confirmationEmail(name, (file) => `cid:${file}`),
    attachments,
  });
  console.log(res.status, await res.text());
}
