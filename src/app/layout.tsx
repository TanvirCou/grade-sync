import type { Metadata } from 'next';
import { Lexend } from 'next/font/google';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import ErrorWatch from '@/components/Layout/ErrorWatch';
import { ToastContainer } from 'react-toastify';

// Lexend was drawn to make reading easier, which suits a school.
const lexend = Lexend({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-lexend',
});

export const metadata: Metadata = {
  title: 'GradeSync',
  description: 'Timetables, attendance and results for the whole school.',
};

const clerkAppearance = {
  variables: {
    colorPrimary: '#1E3A6E',
    colorText: '#161F33',
    colorTextSecondary: '#56607A',
    colorDanger: '#8C2F22',
    borderRadius: '0.5rem',
    fontFamily: 'var(--font-lexend), system-ui, sans-serif',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en" className={lexend.variable}>
        <body className="antialiased" suppressHydrationWarning>
          {children}
          <ErrorWatch />
          <ToastContainer position="bottom-right" theme="light" />
        </body>
      </html>
    </ClerkProvider>
  );
}
