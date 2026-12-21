import "@fontsource-variable/nunito";
import "@fontsource-variable/manrope";
import "./style.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bg">
      <body>{children}</body>
    </html>
  );
}
