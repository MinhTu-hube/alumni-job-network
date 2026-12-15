'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Briefcase, User, LogOut, PlusCircle, GraduationCap } from 'lucide-react';

export default function Navbar() {
  const [user, setUser] = useState(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    } else {
      setUser(null);
    }
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/login');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-blue-600">
          <GraduationCap className="w-7 h-7" />
          <span>AlumniJob AI</span>
        </Link>

        <div className="flex items-center gap-6 text-sm font-medium text-slate-700">
          <Link href="/jobs" className="flex items-center gap-1.5 hover:text-blue-600">
            <Briefcase className="w-4 h-4" /> Việc làm & Gợi ý AI
          </Link>

          {user?.role === 'employer' && (
            <Link href="/employer" className="flex items-center gap-1.5 text-emerald-600 hover:text-emerald-700">
              <PlusCircle className="w-4 h-4" /> Cổng Tuyển dụng
            </Link>
          )}

          {user && user.role !== 'employer' && (
            <Link href="/profile" className="flex items-center gap-1.5 hover:text-blue-600">
              <User className="w-4 h-4" /> Hồ sơ & CV
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <span className="text-slate-600">
                {user.full_name} <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase">{user.role}</span>
              </span>
              <button onClick={handleLogout} className="text-red-500 hover:text-red-600 flex items-center gap-1">
                <LogOut className="w-4 h-4" /> Thoát
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="px-4 py-2 rounded-lg hover:bg-slate-100">Đăng nhập</Link>
              <Link href="/register" className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">Đăng ký</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}