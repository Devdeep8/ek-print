import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { LanguageProvider } from "@/lib/i18n";

// Inter — body, buttons, prices (client brand spec)
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// Poppins — headings only (client brand spec)
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  // The app has its own हिंदी/English toggle; stop Chrome's
  // translate-this-page prompt from appearing on every refresh.
  other: { google: "notranslate" },
  applicationName: "EK Print",
  title: {
    default: "EK Print — Quality Through Technology",
    template: "%s | EK Print",
  },
  description:
    "EK Print — online printing store. Visiting cards, marketing materials, ID cards, packaging, labels & custom printing. Design, customise and order online.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#00a859", // EK Green
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("h-full antialiased", poppins.variable, inter.variable, "font-sans")}>
      <body className="min-h-full flex flex-col">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
