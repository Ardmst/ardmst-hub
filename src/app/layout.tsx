import type { Metadata, Viewport } from "next";
import { EB_Garamond } from "next/font/google";
import localFont from "next/font/local";
import { SheetKit } from "@/components/SheetKit";
import { Stars } from "@/components/Stars";
import { SITE } from "@/lib/site";
import "@/styles/theme.css";
import "@/styles/sheet-kit.css";
import "@/styles/site.css";

/**
 * theme.css and sheet-kit.css are verbatim copies of the workspace's shared files
 * (one look for ardmst.my.id and portofolio.ardmst.my.id). This site's own rules are
 * in site.css, loaded last.
 */

/**
 * Bebas Neue, self-hosted from the @fontsource package (the same file Google Fonts serves)
 * instead of next/font/google, for one reason: the face declares 0.95em of ascent and
 * 0.35em of descent around capitals that are 0.7em tall, so every line of it carries an
 * invisible box a quarter of an em above its letters. At 600px that box lay over the
 * sentence and the button standing on the name and took their clicks. The overrides cut
 * the box to the letters (0.7em up, 0.1em down). The baseline does not move: the box is
 * trimmed equally about its centre.
 *
 * display "block", not "swap": the name is fitted to the screen by this face's measured
 * width, and any fallback face is nearly twice as wide, so a swap painted ARDMS cut off by
 * the right edge until the file arrived. Blocked, the name waits (three seconds at most)
 * and arrives right; the sentence, the button and the portrait do not wait for it.
 */
const bebasNeue = localFont({
  src: "../../node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-display",
  display: "block",
  declarations: [
    { prop: "ascent-override", value: "70%" },
    { prop: "descent-override", value: "10%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

/** EB Garamond, upright only: nothing on this page is set in italic, and a preloaded italic would cost 48 kB. */
const garamond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal"],
  variable: "--font-text",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.title,
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.fullName, url: SITE.url }],
  creator: SITE.fullName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#0a0b0e" };

/**
 * Runs before first paint: marks the document as scripted (`js`), so entrances only hide
 * content when script really runs. Dark is the default (matching portofolio.ardmst.my.id),
 * so it also shows without script; a visitor who chose Light keeps it.
 */
const HEAD = `(function(d){d.classList.add('js');try{if(localStorage.getItem('ardmst-theme')==='light')d.removeAttribute('data-theme')}catch(e){}})(document.documentElement)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bebasNeue.variable} ${garamond.variable}`} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD }} />
      </head>
      <body>
        <Stars />
        {children}
        <SheetKit />
      </body>
    </html>
  );
}
