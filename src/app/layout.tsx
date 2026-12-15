import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://vitrina.alejoanaya.dev"),
  title: {
    default: "Vitrina Sport",
    template: "%s | Vitrina Sport",
  },
  description: "Premium sports commerce, membership, live order tracking, and payment exploration.",
  icons: {
    icon: "/brand/vitrina-mark.png",
  },
  openGraph: {
    title: "Vitrina Sport",
    description: "Every move, in view.",
    images: ["/brand/vitrina-lockup.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
