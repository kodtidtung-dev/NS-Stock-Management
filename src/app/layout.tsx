import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { AuthProvider } from "@/contexts/AuthContext";
import AppShell from "@/components/AppShell";
import { Toaster } from "sonner";
import "./globals.css";

const plexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-thai",
});

export const metadata: Metadata = {
  title: "NS Stock Management",
  description: "ระบบจัดการสต็อก",
  icons: {
    icon: [
      { url: "/ns.logowhite.png", sizes: "16x16" },
      { url: "/ns.logowhite.png", sizes: "32x32" },
      { url: "/ns.logowhite.png", sizes: "48x48" },
    ],
    shortcut: "/ns.logowhite.png",
    apple: [
      { url: "/ns.logowhite.png", sizes: "180x180" },
      { url: "/ns.logowhite.png", sizes: "152x152" },
      { url: "/ns.logowhite.png", sizes: "120x120" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={`${plexThai.variable} ${plexThai.className}`}>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
        <Toaster 
          position="top-right"
          richColors
          closeButton
          theme="dark"
        />
      </body>
    </html>
  );
}
