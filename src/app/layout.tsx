import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LINE OA Webchat | Robolingo Assessment",
  description:
    "Webchat dashboard for receiving and replying to LINE Official Account messages in real time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="h-full bg-slate-100 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
