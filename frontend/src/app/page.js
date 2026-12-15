import Link from 'next/link';
import { Sparkles, UploadCloud, BellRing, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="py-12">
      <div className="text-center max-w-3xl mx-auto space-y-6">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-medium">
          <Sparkles className="w-4 h-4" /> Tích hợp AI Vector Matching (pgvector) & AWS Cloud
        </span>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900">
          Mạng lưới Cựu sinh viên & Tuyển dụng Thông minh
        </h1>
        <p className="text-lg text-slate-600">
          Kết nối sinh viên, cựu sinh viên và doanh nghiệp. Hệ thống tự động phân tích ngữ nghĩa kỹ năng bằng AI và gửi thông báo việc làm phù hợp qua AWS SNS.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <Link href="/jobs" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
            Khám phá việc làm <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/register" className="px-6 py-3 rounded-xl bg-white border border-slate-300 font-semibold hover:bg-slate-50">
            Tạo tài khoản ngay
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mt-16">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <UploadCloud className="w-8 h-8 text-blue-600" />
          <h3 className="font-bold text-lg">Lưu trữ CV trên AWS S3</h3>
          <p className="text-sm text-slate-600">Tải lên CV định dạng PDF/DOCX an toàn và trích xuất kỹ năng tự động thành vector 384 chiều.</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <Sparkles className="w-8 h-8 text-emerald-600" />
          <h3 className="font-bold text-lg">Khớp nối AI Cosine Similarity</h3>
          <p className="text-sm text-slate-600">Tính toán mức độ tương đồng ngữ nghĩa giữa hồ sơ ứng viên và mô tả công việc trên PostgreSQL pgvector.</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <BellRing className="w-8 h-8 text-amber-600" />
          <h3 className="font-bold text-lg">Thông báo tự động AWS SNS</h3>
          <p className="text-sm text-slate-600">Nhận email cảnh báo ngay lập tức khi nhà tuyển dụng đăng công việc khớp với năng lực của bạn.</p>
        </div>
      </div>
    </div>
  );
}