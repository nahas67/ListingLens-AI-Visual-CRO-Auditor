import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ListingLens — Multi-Model Visual CRO Auditor',
  description:
    'Audit e-commerce product listing images across Shopify, Amazon, and D2C with a 3-stage multi-model AI pipeline to uncover conversion killers and generate designer-ready rewrites.',
  openGraph: {
    title: 'ListingLens — Multi-Model Visual CRO Auditor',
    description:
      'Audit e-commerce product listing images with a 3-stage multi-model AI pipeline to uncover visual conversion killers and generate designer-ready copy rewrites.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ListingLens — Multi-Model Visual CRO Auditor',
    description:
      'Audit e-commerce product listing images with a 3-stage multi-model AI pipeline to uncover visual conversion killers and generate designer-ready copy rewrites.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#FAFAFA] text-[#0F172A] selection:bg-slate-900 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
