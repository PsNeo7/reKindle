import ThemeProvider from '@/components/common/ThemeProvider';
import '@/styles/themes/analog.css';
import '@/styles/globals.css';
import '@/styles/library.css';
import '@/styles/reader.css';

export const metadata = {
  title: 'ReKindle — Read Again',
  description: 'An AI-powered e-reader for people getting back into reading. Smart recaps, language simplification, and distraction-free design.',
  manifest: '/manifest.json',
  themeColor: '#FAF6F1',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
