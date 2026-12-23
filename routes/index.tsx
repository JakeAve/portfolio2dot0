import type { PageProps } from "fresh";
import { Head } from "fresh/runtime";
import { FullHeightSection } from "../components/FullHeightSection.tsx";
import Eclipse from "../islands/Eclipse.tsx";
import Hyperspace from "../islands/Hyperspace.tsx";
import { Footer } from "../components/Footer.tsx";
import { SocialIcons } from "../components/SocialIcons.tsx";
import Animations from "../islands/Animations.tsx";
import ContactForm from "../islands/ContactForm.tsx";
import PageLoading from "../islands/PageLoading.tsx";
import Linework from "../islands/Linework.tsx";
import { TITLE } from "../utils/meta.ts";

interface HomeProps {
  start: number;
}

export default function Home(_props: PageProps<HomeProps>) {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
      </Head>
      <main>
        <FullHeightSection
          class="relative flex items-center justify-center bg-transparent isolate dark:bg-gray-800 first-sec"
          data-content="╲╱"
        >
          <SocialIcons />
          <h1 class="items-center content-center h-full max-w-4xl m-auto text-gray-900 box-border text-9xl grid dark:text-gray-100">
            <span class="animate__animated animate__zoomInDown animate__delay-1s text-8xl md:text-9xl font-retro justify-self-stretch">
              Hello,
            </span>
            <span class="animate__animated animate__zoomInUp animate__delay-1s font-techno justify-self-center">
              I'm
            </span>
            <span class="animate__animated animate__zoomInRight animate__delay-1s font-display justify-self-end">
              Jake
            </span>
          </h1>
          <div class="w-32 h-32 bg-yellow-300 md:w-64 md:h-64 animate-square-1 mix-blend-color-dodge">
          </div>
          <div class="w-40 h-40 bg-yellow-400 rounded-full md:h-80 md:w-80 animate-circle-1 mix-blend-color-dodge">
          </div>
          <pre class="absolute bottom-0 right-0 p-4 text-gray-400 dark:text-gray-600 text-xs whitespace-pre-wrap break-words">
            PGP Fingerprint: 20C8 F929 9F59 0004 0E48 C12C 454F 0481 E4D4 017F
          </pre>
        </FullHeightSection>
        <div class="bg-gray-900">
          <Eclipse />
          {/* Tucked under the eclipse's last screen, which opens onto it */}
          <div class="-mt-[100vh]">
            <Hyperspace />
          </div>
        </div>
        <FullHeightSection class="relative">
          <Linework />
          <ContactForm
            captchaSiteKey={Deno.env.get("CAPTCHA_SITE_KEY") as string}
          />
        </FullHeightSection>
        <Footer />
      </main>
      <Animations />
      <PageLoading />
    </>
  );
}
