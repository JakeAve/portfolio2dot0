import { JSX } from "preact";

interface ResponsiveImgProps extends JSX.ImgHTMLAttributes<HTMLImageElement> {
  srcName: string;
  /** A `${srcName}-dark-*.webp` set exists, used when the OS is in dark mode */
  hasDark?: boolean;
}

const DARK = "(prefers-color-scheme: dark)";

export function ResponsiveImg(props: ResponsiveImgProps) {
  const { srcName, hasDark, class: className, ...rest } = props;

  const srcSet = (name: string) => `${name}-md.webp 480w, ${name}-lg.webp 800w`;

  const sizes = `(max-width: 768px) 480px, 800px`;

  const src = `${srcName}.png`;

  return (
    <div class="relative">
      <picture>
        {hasDark && <source media={DARK} srcSet={`${srcName}-dark-xs.webp`} />}
        <img
          src={`${srcName}-xs.webp`}
          class="absolute top-0 left-0 h-full filter blur-2xl transform origin-center scale-100"
          alt=""
        />
      </picture>
      <picture>
        {hasDark && (
          <source
            media={DARK}
            srcSet={srcSet(`${srcName}-dark`)}
            sizes={sizes}
          />
        )}
        <img
          srcSet={srcSet(srcName)}
          sizes={sizes}
          src={src}
          class={"relative max-h-96 " + className}
          {...rest}
        />
      </picture>
    </div>
  );
}
