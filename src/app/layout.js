import "./globals.css";

export const metadata = {
  title: "时光引擎 TimeScape — AI 数字传记平台",
  description:
    "为长辈打造沉浸式多模态数字家史馆。基于 AI 共情访谈提取珍贵回忆，3D 时光画廊永久留存，让岁月不仅被记忆，更能被看见。",
  keywords: [
    "数字传记",
    "AI访谈",
    "家史馆",
    "3D画廊",
    "适老化",
    "TimeScape",
    "时光引擎",
  ],
  openGraph: {
    title: "时光引擎 TimeScape",
    description: "让岁月不仅被记忆，更能被看见。AI 数字传记平台。",
    type: "website",
    locale: "zh_CN",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#080810",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
