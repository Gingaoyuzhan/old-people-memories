import "./globals.css";

export const metadata = {
  title: "时光引擎 (TimeScape) - 数字回忆录",
  description: "基于AI的适老化多模态人生传记平台",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
      </body>
    </html>
  );
}
