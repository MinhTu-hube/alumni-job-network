'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import {
  Sparkles,
  Building2,
  CheckCircle2,
  Send,
  Clock,
  XCircle,
  Search,
  GraduationCap,
} from 'lucide-react';

const STATUS_BADGE = {
  notified: { label: 'AI đề xuất', className: 'bg-sky-100 text-sky-800', icon: Sparkles },
  applied: { label: 'Đã ứng tuyển', className: 'bg-amber-100 text-amber-800', icon: Clock },
  accepted: { label: 'Đã duyệt', className: 'bg-emerald-100 text-emerald-800', icon: CheckCircle2 },
  rejected: { label: 'Chưa phù hợp', className: 'bg-rose-100 text-rose-700', icon: XCircle },
};

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [myApps, setMyApps] = useState([]);
  const [tab, setTab] = useState('all'); // 'all' | 'applied'
  const [searchQuery, setSearchQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState(''); // '' | 'alumni' | 'employer'
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set('q', filters.q);
      if (filters.skill) params.set('skill', filters.skill);
      if (filters.role) params.set('role', filters.role);

      const queryString = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/jobs${queryString}`);
      const list = Array.isArray(data) ? data : data.jobs || data.data || [];
      setJobs(list);

      try {
        const appData = await apiRequest('/jobs/applications/me');
        setMyApps(appData.applications || []);
      } catch {
        setMyApps([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadData({ q: searchQuery, skill: skillFilter, role: roleFilter });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSkillFilter('');
    setRoleFilter('');
    loadData({});
  };

  const getAppByJobId = (jobId) => myApps.find((a) => a.job_id === jobId);

  const handleApply = async (jobId) => {
    setApplyingId(jobId);
    setMessage('');
    setError('');
    try {
      const res = await apiRequest(`/jobs/${jobId}/apply`, { method: 'POST' });
      const newApp = res.application;
      setMyApps((prev) => {
        const filtered = prev.filter((a) => a.job_id !== jobId);
        return newApp ? [{ ...newApp, job_id: jobId }, ...filtered] : filtered;
      });
      setMessage('Ứng tuyển thành công! Nhà tuyển dụng đã nhận được thông tin của bạn.');
      loadData({ q: searchQuery, skill: skillFilter, role: roleFilter });
    } catch (err) {
      setError(err.message);
    } finally {
      setApplyingId(null);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-500">Đang tải danh sách việc làm...</div>;

  const appliedJobs = myApps.filter((a) => ['applied', 'accepted', 'rejected'].includes(a.status));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Cơ hội việc làm & Gợi ý AI</h1>
          <p className="text-sm text-slate-600">
            Tìm kiếm việc làm, lọc tin giới thiệu từ Cựu sinh viên (Alumni) và xem điểm tương đồng ngữ nghĩa từ hồ sơ kỹ năng.
          </p>
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-xl self-start">
          <button
            onClick={() => setTab('all')}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
              tab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả ({jobs.length})
          </button>
          <button
            onClick={() => setTab('applied')}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
              tab === 'applied' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đã ứng tuyển ({appliedJobs.length})
          </button>
        </div>
      </div>

      {tab === 'all' && (
        <form
          onSubmit={handleSearch}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm vị trí, công ty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <input
              type="text"
              placeholder="Lọc kỹ năng (VD: React)"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
            >
              <option value="">Tất cả nguồn</option>
              <option value="alumni">Cựu sinh viên</option>
              <option value="employer">Doanh nghiệp</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
            >
              Lọc
            </button>
            {(searchQuery || skillFilter || roleFilter) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="py-2 px-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
              >
                Xóa
              </button>
            )}
          </div>
        </form>
      )}

      {message && (
        <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

      {tab === 'all' ? (
        jobs.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
            Không tìm thấy tin tuyển dụng phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid gap-4">
            {jobs.map((job) => {
              const app = getAppByJobId(job.id);
              const rawScore = app?.match_score ?? job.match_score ?? job.similarity;
              const percent =
                rawScore !== undefined && rawScore !== null
                  ? rawScore <= 1
                    ? (rawScore * 100).toFixed(1)
                    : Number(rawScore).toFixed(1)
                  : null;
              const isApplied = app && ['applied', 'accepted', 'rejected'].includes(app.status);
              const badge = app?.status ? STATUS_BADGE[app.status] : null;
              const BadgeIcon = badge?.icon;

              return (
                <div
                  key={job.id}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                      {job.poster_role === 'alumni' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-800">
                          <GraduationCap className="w-3.5 h-3.5" /> Alumni Referral
                        </span>
                      )}
                      {percent && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          <Sparkles className="w-3.5 h-3.5" /> Phù hợp {percent}%
                        </span>
                      )}
                      {badge && (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}>
                          <BadgeIcon className="w-3.5 h-3.5" /> {badge.label}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-blue-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="w-4 h-4" /> {job.company_name || 'Doanh nghiệp đối tác'}
                      </span>
                      {job.posted_by && (
                        <span className="text-xs text-slate-500 font-normal">
                          Đăng bởi: {job.posted_by}
                        </span>
                      )}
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
        )
      ) : appliedJobs.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
          Bạn chưa ứng tuyển công việc nào.
        </div>
      ) : (
        <div className="grid gap-4">
          {appliedJobs.map((app) => {
            const badge = STATUS_BADGE[app.status] || STATUS_BADGE.applied;
            const BadgeIcon = badge.icon;
            const percent =
              app.match_score !== undefined && app.match_score !== null
                ? app.match_score <= 1
                  ? (app.match_score * 100).toFixed(1)
                  : Number(app.match_score).toFixed(1)
                : null;
            return (
              <div
                key={app.application_id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-900">{app.title}</h2>
                    {percent && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <Sparkles className="w-3.5 h-3.5" /> Khớp {percent}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                    <Building2 className="w-4 h-4" /> {app.company_name}
                  </div>
                  <p className="text-xs text-slate-500">Kỹ năng: {app.required_skills}</p>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold self-start md:self-center ${badge.className}`}>
                  <BadgeIcon className="w-4 h-4" /> {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}