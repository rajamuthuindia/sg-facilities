import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata = {
  title: "Singapore Facilities Map",
  description: "Find nearby toilets, hawker centres, and other facilities in Singapore.",
  appleWebApp: {
    title: "SG Facilities",
    statusBarStyle: "black-translucent",
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.variable} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
