// The visitor's confirmation email. Email clients drop most CSS, canvas, SVG
// and web fonts, so: tables, inline styles, and pre-rendered art from
// static/email. Colors are app.css tokens; like the site's contact card, text
// is gray and the gold stays in the art.

const ART = "https://jakesportfolio.dev/email";
const SITE = "https://jakesportfolio.dev/";
const GRAY_100 = "#f5f5f5";
const GRAY_400 = "#a3a3a3";
const GRAY_700 = "#404040";
const GRAY_800 = "#262626";
const GRAY_900 = "#171717";
const SERIF = "Georgia,'Times New Roman',serif";
const CAPS =
  "font-family:Lato,Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:4px;text-transform:uppercase;";

export const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => `&#${c.charCodeAt(0)};`,
  );

const hosted = (name: string) => `${ART}/${name}.gif`;

export function confirmationEmail(name: string, art = hosted) {
  const img = (file: string, alt: string) =>
    `<img src="${
      art(file)
    }" width="560" alt="${alt}" style="display:block;width:100%;max-width:560px;height:auto;border:0;margin:0 auto;font-family:${SERIF};font-size:32px;text-align:center;color:${GRAY_100};">`;
  const link = (label: string) =>
    `<a href="${SITE}" style="color:${GRAY_400};">${label}</a>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
</head>
<body style="margin:0;padding:0;background-color:${GRAY_900};">
<div style="display:none;max-height:0;overflow:hidden;">Your inquiry has been sent to the overlord.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${GRAY_900}" style="background-color:${GRAY_900};">
<tr><td align="center" style="padding:24px 8px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;border:1px solid ${GRAY_700};">
  <tr><td style="padding:8px;">${img("confirmation", "Let's link up")}</td></tr>
  <tr><td align="center" style="padding:8px 24px;font-family:${SERIF};font-size:17px;line-height:1.7;color:${GRAY_100};">
    <p style="margin:0 0 16px;font-size:22px;word-break:break-word;overflow-wrap:anywhere;">Thank you for your inquiry, ${
    escapeHtml(String(name || "Whatever your name is").slice(0, 100))
  }.</p>
    <p style="margin:0 0 24px;">This is an automatic response from ${
    link("jakesportfolio.dev")
  } to confirm your inquiry has been sent to the overlord.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td bgcolor="${GRAY_800}" style="border:1px solid ${GRAY_700};border-radius:6px;">
      <a href="${SITE}" style="display:block;padding:12px 28px;${CAPS}color:${GRAY_100};text-decoration:none;">Revisit the site</a>
    </td></tr></table>
    <p style="margin:24px 0 0;">Best,<br><em>Jake's mail robot</em></p>
  </td></tr>
  <tr><td style="padding:16px 8px 24px;">${img("divider", "")}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}
