import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppProviders } from "@/presentation/providers/AppProviders";
import { Toaster } from "@/presentation/components/ui/sileo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CCTP Bridge · Native USDC across Ethereum, Stellar & EVM",
  description:
    "Bridge native USDC between Ethereum, Stellar, Arbitrum, Base, Avalanche, Optimism and Polygon using Circle's Cross-Chain Transfer Protocol.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={`${inter.variable} font-sans antialiased`}>
        <AppProviders>{children}</AppProviders>
        <Toaster />
      </body>
    </html>
  );
}
