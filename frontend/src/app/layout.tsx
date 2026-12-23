import type { Metadata } from "next";
import { Bricolage_Grotesque, Source_Sans_3 } from "next/font/google";
import { Suspense } from "react";
import { Assistant } from "@/components/Assistant";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Footer } from "@/components/Footer";
import { Header, HeaderFallback } from "@/components/Header";
import { AssistantProvider } from "@/lib/assistant";
import "./globals.css";

const heading = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600"], variable: "--font-bricolage" });
const body = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-source" });

export const metadata: Metadata = {
  title: { default: "PhytoScan: plant disease check from a leaf photo", template: "%s | PhytoScan" },
  description: "Upload a photo of one leaf and see the most likely plant disease, with a confidence score for each match.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-[60] rounded-md bg-leaf px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <AuthProvider>
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <AssistantProvider>
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
            <Assistant />
          </AssistantProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
