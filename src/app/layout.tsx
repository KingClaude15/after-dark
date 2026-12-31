import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "After Dark",
  description: "Start sweet. Go deeper when you are both ready. Private live game for two. 21+ only.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-dark-950 text-white min-h-screen">
        {children}
      </body>
    </html>
  );
}
