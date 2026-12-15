'use client';
import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { UploadCloud, Save, FileText, CheckCircle2 } from 'lucide-react';

export default function ProfilePage() {
  const [skillsText, setSkillsText] = useState('');
  const [education, setEducation] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const data = await apiRequest('/profiles/me');
      const p = data.profile || data;
      setSkillsText(p.skills_text || '');
      setEducation(p.education || '');
      setCvUrl(p.cv_s3_url || p.cv_url || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await apiRequest('/profiles/me', {
        method: 'PUT',
        body: JSON.stringify({
          skills_text: skillsText,
          education,
        }),
      });
      setMessage('Đã lưu hồ sơ và cập nhật vector AI 384 chiều thành công!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCV = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setMessage('');
    setError('');
    try {
      const formData = new FormData();
      formData.append('cv', file);
      const data = await apiRequest('/profiles/upload-cv', {
        method: 'POST',
        body: formData,
      });
      const newUrl = data.cv_s3_url || data.url || data.profile?.cv_s3_url || '';
      if (newUrl) setCvUrl(newUrl);
      setMessage('Tải CV lên Amazon S3 thành công!');
      setFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-500">Đang tải hồ sơ...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Hồ sơ năng lực & CV</h1>

      {message && (
        <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}

      <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-semibold text-lg">Thông tin kỹ năng (Dùng cho AI Matching)</h2>
        <div>
          <label className="block text-sm font-medium mb-1">Học vấn / Chuyên ngành</label>
          <input
            type="text"
            placeholder="VD: Kỹ thuật Phần mềm - ĐH Công nghệ Thông tin"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Kỹ năng & Kinh nghiệm</label>
          <textarea
            rows={4}
            required
            placeholder="VD: Node.js, React, Next.js, PostgreSQL, AWS S3, Docker..."
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
          <p className="text-xs text-slate-500 mt-1">
            Khi lưu, mô hình all-MiniLM-L6-v2 sẽ tự động chuyển văn bản này thành vector 384 chiều để khớp việc làm.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {saving ? 'Đang sinh vector...' : 'Lưu hồ sơ'}
        </button>
      </form>

      <form onSubmit={handleUploadCV} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-semibold text-lg">Tải lên CV (Amazon S3)</h2>
        {cvUrl && (
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-700 truncate">
              <FileText className="w-4 h-4 text-blue-600 shrink-0" /> CV hiện tại trên AWS S3
            </span>
            <a href={cvUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-medium hover:underline shrink-0 ml-2">
              Xem tệp
            </a>
          </div>
        )}
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
        />
        <button
          type="submit"
          disabled={!file || uploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          <UploadCloud className="w-4 h-4" /> {uploading ? 'Đang tải lên S3...' : 'Tải CV lên AWS S3'}
        </button>
      </form>
    </div>
  );
}