import type { Metadata } from "next";
import { Lora, Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/Header";

const serif = Lora({ subsets: ["latin", "cyrillic"], variable: "--font-serif", display: "swap" });
const display = Playfair_Display({ subsets: ["latin", "cyrillic"], variable: "--font-display", display: "swap" });
const sans = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Эхо Слова — Logos Reflect",
  description: "Digital journal of the spiritual path: read the Bible, record revelations, see your growth.",
};

const themeScript = `(function(){try{var t=localStorage.getItem('lr-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning className={`${serif.variable} ${display.variable} ${sans.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>
          <Header />
          <main className="main">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
