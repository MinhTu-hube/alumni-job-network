'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Sparkles, Building2, CheckCircle2, Send } from 'lucide-react';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [appliedIds, setAppliedIds] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      const data = await apiRequest('/jobs');
      const list = Array.isArray(data) ? data : data.jobs || data.data || [];
      setJobs(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (jobId) => {
    setApplyingId(jobId);
    setMessage('');
    setError('');
    try {
      await apiRequest(`/jobs/${jobId}/apply`, { method: 'POST' });
      setAppliedIds((prev) => [...prev, jobId]);
      setMessage('Ứng tuyển thành công! Nhà tuyển dụng đã nhận được thông tin của bạn.');
    } catch (err) {
      setError(err.message);
    } finally {
      setApplyingId(null);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-500">Đang tải danh sách việc làm...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cơ hội việc làm & Gợi ý AI</h1>
        <p className="text-sm text-slate-600">Danh sách công việc được tính điểm tương đồng ngữ nghĩa từ hồ sơ kỹ năng của bạn.</p>
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

      {jobs.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
          Chưa có tin tuyển dụng nào được đăng.
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((job) => {
            const rawScore = job.match_score ?? job.similarity;
            const percent = rawScore !== undefined && rawScore !== null
              ? (rawScore <= 1 ? (rawScore * 100).toFixed(1) : Number(rawScore).toFixed(1))
              : null;
            const isApplied = appliedIds.includes(job.id) || job.status === 'applied';

            return (
              <div key={job.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                    {percent && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <Sparkles className="w-3.5 h-3.5" /> Phù hợp {percent}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                    <Building2 className="w-4 h-4" /> {job.company_name || 'Doanh nghiệp đối tác'}
                  </div>
                  <p className="text-sm text-slate-600">{job.description}</p>
                  {job.required_skills && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.required_skills.split(',').map((skill, idx) => (
                        <span key={idx} className="px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-md text-xs font-medium">
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  <button
                    onClick={() => handleApply(job.id)}
                    disabled={isApplied || applyingId === job.id}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isApplied
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    {isApplied ? 'Đã ứng tuyển' : applyingId === job.id ? 'Đang gửi...' : 'Ứng tuyển ngay'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
