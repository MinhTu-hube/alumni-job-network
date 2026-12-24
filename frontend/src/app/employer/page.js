'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { PlusCircle, Sparkles, Users, CheckCircle2, FileText, Check, X } from 'lucide-react';

const STATUS_BADGE = {
  notified: { label: 'AI đề xuất', className: 'bg-sky-100 text-sky-800' },
  applied: { label: 'Đã nộp đơn', className: 'bg-amber-100 text-amber-800' },
  accepted: { label: 'Đã duyệt', className: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Từ chối', className: 'bg-rose-100 text-rose-700' },
};

export default function EmployerPage() {
  const [form, setForm] = useState({
    title: '',
    company_name: '',
    description: '',
    required_skills: '',
  });
  const [jobs, setJobs] = useState([]);
  const [matchedResult, setMatchedResult] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [updatingAppId, setUpdatingAppId] = useState(null);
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

  const handleSelectJob = async (job) => {
    setSelectedJob(job);
    setLoadingApplicants(true);
    setError('');
    try {
      const data = await apiRequest(`/jobs/${job.id}/matches`);
      setApplicants(data.matches || []);
    } catch (err) {
      setApplicants([]);
      setError(err.message);
    } finally {
      setLoadingApplicants(false);
    }
  };

  const handleUpdateStatus = async (applicationId, newStatus) => {
    setUpdatingAppId(applicationId);
    setError('');
    setMessage('');
    try {
      await apiRequest(`/jobs/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setApplicants((prev) =>
        prev.map((a) => (a.application_id === applicationId ? { ...a, status: newStatus } : a))
      );
      setMessage(newStatus === 'accepted' ? 'Đã duyệt hồ sơ ứng viên.' : 'Đã cập nhật trạng thái từ chối.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingAppId(null);
    }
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
        <p className="text-sm text-slate-600">Đăng tin tuyển dụng để AI tự động tìm ứng viên phù hợp, gửi email AWS SNS và quản lý hồ sơ ứng tuyển.</p>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" /> {message}
        </div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

      <div className="grid lg:grid-cols-2 gap-8">
        <form onSubmit={handleCreateJob} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 self-start">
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
            <p className="text-xs text-slate-500">Bấm vào một tin tuyển dụng để xem danh sách ứng viên, mở CV S3 và duyệt hồ sơ.</p>
            {jobs.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có tin tuyển dụng nào.</p>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => {
                  const isSelected = selectedJob?.id === job.id;
                  return (
                    <button
                      type="button"
                      key={job.id}
                      onClick={() => handleSelectJob(job)}
                      className={`w-full text-left p-3.5 rounded-xl border transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500'
                          : 'border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">{job.title}</div>
                      <div className="text-xs text-blue-600 font-medium">{job.company_name}</div>
                      <div className="text-xs text-slate-500 mt-1">Kỹ năng: {job.required_skills}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedJob && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-slate-900">
            Quản lý ứng viên: <span className="text-blue-600">{selectedJob.title}</span> ({selectedJob.company_name})
          </h2>

          {loadingApplicants ? (
            <p className="text-sm text-slate-500">Đang tải danh sách ứng viên...</p>
          ) : applicants.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có ứng viên nào ứng tuyển hoặc được AI đề xuất cho tin này.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Ứng viên</th>
                    <th className="py-2.5 px-3 font-semibold">Độ khớp AI</th>
                    <th className="py-2.5 px-3 font-semibold">CV (S3)</th>
                    <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applicants.map((a) => {
                    const score =
                      a.match_score !== null && a.match_score !== undefined
                        ? a.match_score <= 1
                          ? (a.match_score * 100).toFixed(1)
                          : Number(a.match_score).toFixed(1)
                        : null;
                    const badge = STATUS_BADGE[a.status] || STATUS_BADGE.notified;
                    return (
                      <tr key={a.application_id}>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{a.full_name}</div>
                          <div className="text-xs text-slate-500">{a.email}</div>
                        </td>
                        <td className="py-3 px-3">
                          {score ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                              {score}%
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Chưa có</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {a.cv_s3_url ? (
                            <a href={a.cv_s3_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1 text-xs font-medium">
                              <FileText className="w-3.5 h-3.5" /> Xem CV
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Chưa tải</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={updatingAppId === a.application_id || a.status === 'accepted'}
                              onClick={() => handleUpdateStatus(a.application_id, 'accepted')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40"
                            >
                              <Check className="w-3.5 h-3.5" /> Duyệt
                            </button>
                            <button
                              type="button"
                              disabled={updatingAppId === a.application_id || a.status === 'rejected'}
                              onClick={() => handleUpdateStatus(a.application_id, 'rejected')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-40"
                            >
                              <X className="w-3.5 h-3.5" /> Từ chối
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}