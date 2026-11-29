import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '灵磐 (LingPan) - 企业深度应用智能体构建与运行平台',
  description: 'Enterprise Deep-Agent Build & Runtime Platform / AgentOps',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
