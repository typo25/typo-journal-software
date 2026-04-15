import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/Sidebar';

export const metadata: Metadata = {
  title: 'Futures Journal',
  description: 'Professional futures trading journal',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ backgroundColor: '#050508' }}>
      <body style={{ backgroundColor: '#050508' }} className="text-gray-100 min-h-screen flex">
        <Sidebar />
        <main className="flex-1 ml-64 p-8 min-h-screen overflow-auto">
          {children}
        </main>
      </body>
    </html>
  );
}
