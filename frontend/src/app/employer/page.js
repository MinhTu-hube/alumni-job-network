'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { PlusCircle, Sparkles, Users, CheckCircle2, FileText } from 'lucide-react';

export default function EmployerPage() {
  const [form, setForm] = useState({
    title: '',
    company_name: '',
    description: '',
    required_skills: '',
  });
  const [jobs, setJobs] = useState([]);
  const [matchedResult, setMatchedResult] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const data = await apiRequest('/jobs');
      const list = Array.isArray(data) ? data : data.jobs || data.data || [];
      setJobs(list);
    } catch {}
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    setError('');
    setMatchedResult([]);
    try {
      const data = await apiRequest('/jobs', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMessage(data.message || 'Đăng tin tuyển dụng, khớp ứng viên AI và gửi email AWS SNS thành công!');
      const matches = data.matches || data.matched_candidates || data.candidates || [];
      setMatchedResult(matches);
      setForm({ title: '', company_name: '', description: '', required_skills: '' });
      fetchJobs();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Cổng Nhà tuyển dụng</h1>
        <p className="text-sm text-slate-600">Đăng tin tuyển dụng để AI tự động tìm ứng viên phù hợp và gửi email thông báo qua AWS SNS.</p>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> {message}
        </div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

      <div className="grid lg:grid-cols-2 gap-8">
        <form onSubmit={handleCreateJob} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-blue-600" /> Đăng tin tuyển dụng mới
          </h2>

          <div>
            <label className="block text-sm font-medium mb-1">Vị trí tuyển dụng</label>
            <input type="text" required placeholder="VD: Junior Fullstack Developer" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tên công ty</label>
            <input type="text" required placeholder="VD: FPT Software" value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Kỹ năng yêu cầu (Dùng cho AI Matching)</label>
            <input type="text" required placeholder="VD: Node.js, React, PostgreSQL, AWS" value={form.required_skills}
              onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Mô tả công việc</label>
            <textarea rows={4} required placeholder="Mô tả chi tiết trách nhiệm công việc..." value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>

          <button type="submit" disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50">
            {submitting ? 'Đang đăng tin & chạy AI Matching...' : 'Đăng tin & Kích hoạt AI Matching'}
          </button>
        </form>

        <div className="space-y-6">
          {matchedResult.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm space-y-4">
              <h2 className="font-bold text-lg text-emerald-700 flex items-center gap-2">
                <Sparkles className="w-5 h-5" /> Ứng viên phù hợp vừa được AI tìm thấy
              </h2>
              <div className="space-y-3">
                {matchedResult.map((c, idx) => {
                  const score = c.match_score <= 1 ? (c.match_score * 100).toFixed(1) : Number(c.match_score).toFixed(1);
                  return (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm">{c.full_name || c.email || `Ứng viên #${c.candidate_id || c.user_id}`}</p>
                        <p className="text-xs text-slate-500">{c.skills_text}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                          Khớp {score}%
                        </span>
                        {(c.cv_s3_url || c.cv_url) && (
                          <a href={c.cv_s3_url || c.cv_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" /> CV
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-700" /> Tin tuyển dụng đã đăng ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có tin tuyển dụng nào.</p>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <div key={job.id} className="p-3.5 rounded-xl border border-slate-200">
                    <div className="font-semibold text-slate-900">{job.title}</div>
                    <div className="text-xs text-blue-600 font-medium">{job.company_name}</div>
                    <div className="text-xs text-slate-500 mt-1">Kỹ năng: {job.required_skills}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
