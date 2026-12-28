import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";

export const metadata: Metadata = { title: "Career Buddy", description: "Job search and interview practice in one place" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
