import type { PageProps } from "fresh";
import {
  DESCRIPTION,
  IMAGE_ALT,
  PERSON,
  SITE_URL,
  TITLE,
} from "../utils/meta.ts";

export default function App({ Component }: PageProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Belgrano&family=Handjet:wght@300&family=Josefin+Sans&family=Lato:wght@100;300;400;700&family=Limelight&family=Monoton&family=Raleway+Dots&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/animate.css" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon_io/favicon-32x32.png"
        />
        <link rel="apple-touch-icon" href="/favicon_io/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#171717" />
        <script
          src={`https://www.google.com/recaptcha/api.js?render=${
            Deno.env.get("CAPTCHA_SITE_KEY")
          }`}
          async
          defer
        >
        </script>
        <meta name="description" content={DESCRIPTION} />
        <meta name="author" content="Jake Avery" />
        <link rel="canonical" href={SITE_URL} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:site_name" content="Jake's Portfolio" />
        <meta property="og:image" content={`${SITE_URL}og.jpg`} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={IMAGE_ALT} />
        {/* Twitter/X falls back to the og: title, description and image */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image:alt" content={IMAGE_ALT} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }}
        />
      </head>
      <body>
        <Component />
      </body>
    </html>
  );
}
