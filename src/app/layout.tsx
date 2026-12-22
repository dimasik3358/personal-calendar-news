import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Личный календарь и новости",
  description: "Персональный кабинет с привычками, календарём, развлечениями и адаптивной лентой реальных новостей",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
