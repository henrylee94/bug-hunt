import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bug Hunt — Can you spot the bug?',
  description: 'A daily code-debugging game for backend and software engineers.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
