import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata = {
  title: 'Alumni & Job Network - AI Candidate Matching',
  description: 'Hệ thống kết nối cựu sinh viên và gợi ý việc làm thông minh',
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}