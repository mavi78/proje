import type { Metadata } from "next";
import { Inter, Playfair_Display, Cinzel } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/providers/query-provider";
import { WebSocketProvider } from "@/providers/websocket-provider";
import { ErrorBoundary } from "@/components/providers/error-boundary";
import { CSRFProvider } from "@/components/providers/csrf-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Yıldız Bayan Kuaförü",
    default: "Yıldız Bayan Kuaförü - Güzelliğinizin Yıldızı",
  },
  description:
    "İstanbul'un en modern bayan kuaför salonu - Profesyonel saç bakımı, güzellik hizmetleri ve spa deneyimi. Yıldız Bayan Kuaförü ile güzelliğinizin yıldızı olun.",
  keywords: [
    "yıldız bayan kuaförü",
    "istanbul kuaför",
    "bayan kuaförü",
    "güzellik salonu",
    "saç bakımı",
    "güzellik hizmetleri",
    "spa",
    "makyaj",
    "cilt bakımı",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${inter.variable} ${playfair.variable} ${cinzel.variable}`}
    >
      <body className="font-body bg-background text-foreground antialiased">
        <ErrorBoundary>
          <ThemeProvider>
            <QueryProvider>
              <WebSocketProvider>
                <CSRFProvider>
                  {children}
                  <Toaster />
                </CSRFProvider>
              </WebSocketProvider>
            </QueryProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
