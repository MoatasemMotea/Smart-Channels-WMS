import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "./style.css";
import "./v2.css";
export const metadata = { title: "Smart Channels Warehouse Management System" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
