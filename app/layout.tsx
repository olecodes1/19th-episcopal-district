import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    template: "%s — 19th Episcopal District",
    default: "19th Episcopal District",
  },
  description: "Young People's and Children's Division Administration System",
  icons: { icon: "/19thDistrict.png" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
