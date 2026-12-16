import type { Metadata } from "next";
import { Geist_Mono, Space_Grotesk } from "next/font/google";
import { auth } from "@/auth";
import { AppSessionProvider } from "@/components/app-session-provider";
import { BagDrawer } from "@/components/bag-drawer";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { CartProvider } from "@/context/cart-context";
import { ToastProvider } from "@/context/toast-context";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nexa Store | Modular Microservice Commerce",
  description:
    "Modern e-commerce storefront powered by standalone microservices and Express API Gateway.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <AppSessionProvider session={session}>
            <CartProvider>
              <Navbar />
              <BagDrawer />
              <main className="flex-1">{children}</main>
              <Footer />
            </CartProvider>
          </AppSessionProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
