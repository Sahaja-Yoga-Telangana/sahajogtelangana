import './globals.css'
import type { Metadata } from 'next'
import NextAuthSessionProvider from './provider/sessionProvider'
import LocaleProvider from './provider/localeProvider'
import ThemeProvider from './provider/themeProvider'
import Navbar from '@/components/NavBar'
import Footer from '@/components/Footer'
import { Toaster } from 'react-hot-toast'
import { defaultMetadata } from '@/lib/seo'
import { Analytics } from "@vercel/analytics/react"
import ClientExitIntentNote from '@/components/ClientExitIntentNote'
import { getRequestLocale } from '@/lib/serverLocale'

export const metadata: Metadata = defaultMetadata();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = getRequestLocale();

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..500&family=Manrope:wght@500;600;700&family=Noto+Sans+Telugu:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-sans bg-[color:var(--bg)] text-[color:var(--ink)]">
        <ThemeProvider>
        <LocaleProvider initialLocale={locale}>
          <NextAuthSessionProvider>
            <div className="flex flex-col min-h-screen">
              <Toaster position="top-center" />
              <div aria-hidden className="grain-overlay" />

              <header className="sticky top-0 z-[90] [transform:translate3d(0,0,0)] will-change-transform">
                <Navbar />
              </header>

              <main className="relative z-0 isolate flex-grow">
                {children}
                <Analytics />
              </main>

              <Footer />
            </div>
          </NextAuthSessionProvider>
        </LocaleProvider>
        </ThemeProvider>
        <ClientExitIntentNote />
      </body>
    </html>
  )
}
