import './globals.css'
import type { Metadata } from 'next'
import NextAuthSessionProvider from './provider/sessionProvider'
import LocaleProvider from './provider/localeProvider'
import ThemeProvider from './provider/themeProvider'
import Navbar from '@/components/NavBar'
import Footer from '@/components/Footer'
import AppBottomNav from '@/components/AppBottomNav'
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
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&family=Noto+Sans+Telugu:wght@400;500;600;700&family=Ysabeau:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="font-sans bg-[color:var(--bg)] text-[color:var(--ink)]">
        <ThemeProvider>
        <LocaleProvider initialLocale={locale}>
          <NextAuthSessionProvider>
            <div className="flex flex-col min-h-screen">
              <Toaster position="top-center" />
              <div aria-hidden className="grain-overlay" />

              <header className="sticky top-0 z-30">
                <Navbar />
              </header>

              <main className="flex-grow pb-24 lg:pb-0">
                {children}
                <Analytics />
              </main>

              <Footer />
              <AppBottomNav />
            </div>
          </NextAuthSessionProvider>
        </LocaleProvider>
        </ThemeProvider>
        <ClientExitIntentNote />
      </body>
    </html>
  )
}
