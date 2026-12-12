import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { DemoBanner } from "@/components/Misc";
import { getDataset } from "@/lib/data";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "QmimiIm – Krahaso çmimet e supermarketeve në Kosovë", template: "%s · QmimiIm" },
  description: "Krahaso çmimet e supermarketeve në qytetin tënd, gjej ofertat dhe shportën më të lirë në Kosovë.",
  openGraph: { title: "QmimiIm", description: "Ku është më lirë? Krahaso çmimet e supermarketeve në Kosovë.", locale: "sq_AL", type: "website" },
};
export const viewport: Viewport = { themeColor: "#16a34a", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ds = await getDataset();
  return (
    <html lang="sq" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("qi_theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}` }} /></head>
      <body className="min-h-screen font-sans">
        <DemoBanner isDemo={ds.isDemo} />
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
