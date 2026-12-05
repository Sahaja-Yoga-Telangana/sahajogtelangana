import './globals.css'
import type { Metadata } from 'next'
import { Fraunces, Noto_Sans_Telugu, Ysabeau } from 'next/font/google'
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

const ysabeau = Ysabeau({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ['telugu'],
  variable: '--font-telugu',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = defaultMetadata();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = getRequestLocale();

  return (
    <html lang={locale} className={`${ysabeau.variable} ${fraunces.variable} ${notoSansTelugu.variable}`}>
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
