const { PublishCommand } = require('@aws-sdk/client-sns');
const pool = require('../config/db');
const { snsClient } = require('../config/aws');
const { generateEmbedding } = require('../utils/embeddingService');

// POST /api/jobs - Đăng tin tuyển dụng, tự động tìm ứng viên bằng pgvector & gửi AWS SNS
const createJob = async (req, res) => {
  const { title, company_name, description, required_skills } = req.body;

  if (!title || !company_name || !description) {
    return res.status(400).json({ message: 'Vui lòng nhập tiêu đề, tên công ty và mô tả công việc' });
  }

  try {
    // 1. Tạo vector 384 chiều từ nội dung công việc
    const jobText = `${title}. ${description}. Required skills: ${required_skills || ''}`.trim();
    const embeddingStr = await generateEmbedding(jobText);

    // 2. Lưu tin tuyển dụng vào bảng jobs
    const jobResult = await pool.query(
      `INSERT INTO jobs (employer_id, title, company_name, description, required_skills, embedding)
       VALUES ($1, $2, $3, $4, $5, $6::vector)
       RETURNING id, employer_id, title, company_name, description, required_skills, created_at`,
      [req.user.id, title, company_name, description, required_skills || '', embeddingStr]
    );
    const job = jobResult.rows[0];

    // 3. Truy vấn pgvector tìm ứng viên có độ tương đồng Cosine >= 0.35 (Top 10)
    const matchResult = await pool.query(
      `SELECT u.id AS candidate_id, u.full_name, u.email, p.headline,
              ROUND((1 - (p.embedding <=> $1::vector))::numeric, 4) AS match_score
       FROM profiles p
       JOIN users u ON p.user_id = u.id
       WHERE p.embedding IS NOT NULL
         AND u.id != $2
         AND (1 - (p.embedding <=> $1::vector)) >= 0.35
       ORDER BY match_score DESC
       LIMIT 10`,
      [embeddingStr, req.user.id]
    );

    const matchedCandidates = matchResult.rows;

    // 4. Lưu danh sách ứng viên phù hợp vào bảng applications
    for (const candidate of matchedCandidates) {
      await pool.query(
        `INSERT INTO applications (job_id, candidate_id, match_score, status)
         VALUES ($1, $2, $3, 'notified')`,
        [job.id, candidate.candidate_id, candidate.match_score]
      );
    }

    // 5. Gửi thông báo qua AWS SNS nếu có ứng viên khớp hồ sơ
    let snsStatus = 'Không có ứng viên đạt ngưỡng khớp';
    if (matchedCandidates.length > 0 && process.env.SNS_TOPIC_ARN) {
      try {
        const candidateListText = matchedCandidates
          .map((c) => `- ${c.full_name} (${c.email}) - Độ khớp: ${(c.match_score * 100).toFixed(1)}%`)
          .join('\n');

        await snsClient.send(
          new PublishCommand({
            TopicArn: process.env.SNS_TOPIC_ARN,
            Subject: `[Alumni Job Network] Việc làm mới khớp hồ sơ: ${job.title}`,
            Message: `Công ty ${job.company_name} vừa đăng tin "${job.title}".\n\nDanh sách ứng viên phù hợp được hệ thống AI đề xuất:\n${candidateListText}`,
          })
        );
        snsStatus = `Đã gửi thông báo AWS SNS cho ${matchedCandidates.length} ứng viên`;
      } catch (snsErr) {
        snsStatus = `Lỗi gửi SNS: ${snsErr.message}`;
      }
    }

    res.status(201).json({
      message: 'Đăng tin tuyển dụng và khớp ứng viên thành công',
      job,
      matched_candidates: matchedCandidates,
      sns_notification: snsStatus,
    });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi máy chủ khi đăng tin', error: err.message });
  }
};

// GET /api/jobs - Lấy danh sách tất cả việc làm
// GET /api/jobs?q=...&skill=...&role=... - Lấy danh sách việc làm (có tìm kiếm & lọc)
const getAllJobs = async (req, res) => {
  const { q, skill, role } = req.query;
  const conditions = [];
  const values = [];

  if (q && q.trim()) {
    values.push(`%${q.trim()}%`);
    conditions.push(
      `(j.title ILIKE $${values.length} OR j.company_name ILIKE $${values.length} OR j.description ILIKE $${values.length})`
    );
  }

  if (skill && skill.trim()) {
    values.push(`%${skill.trim()}%`);
    conditions.push(`j.required_skills ILIKE $${values.length}`);
  }

  if (role && ['employer', 'alumni'].includes(role)) {
    values.push(role);
    conditions.push(`u.role = $${values.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const result = await pool.query(
      `SELECT j.id, j.title, j.company_name, j.description, j.required_skills, j.created_at,
              u.full_name AS posted_by, u.role AS poster_role
       FROM jobs j
       JOIN users u ON j.employer_id = u.id
       ${whereClause}
       ORDER BY j.created_at DESC`,
      values
    );
    res.json({ jobs: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải danh sách việc làm', error: err.message });
  }
};

// GET /api/jobs/recommended/me - Gợi ý việc làm phù hợp nhất cho ứng viên đang đăng nhập
const getRecommendedJobs = async (req, res) => {
  try {
    const profileRes = await pool.query('SELECT embedding FROM profiles WHERE user_id = $1', [req.user.id]);
    if (profileRes.rows.length === 0 || !profileRes.rows[0].embedding) {
      return res.status(400).json({ message: 'Bạn cần cập nhật kỹ năng hồ sơ trước khi nhận gợi ý việc làm' });
    }

    const result = await pool.query(
      `SELECT j.id, j.title, j.company_name, j.description, j.required_skills, j.created_at,
              ROUND((1 - (j.embedding <=> p.embedding))::numeric, 4) AS match_score
       FROM jobs j
       CROSS JOIN profiles p
       WHERE p.user_id = $1 AND j.embedding IS NOT NULL
       ORDER BY match_score DESC
       LIMIT 10`,
      [req.user.id]
    );

    res.json({ recommended_jobs: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi gợi ý việc làm', error: err.message });
  }
};

// GET /api/jobs/:id/matches - Nhà tuyển dụng xem danh sách ứng viên khớp với tin đăng
const getJobMatches = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id AS application_id, a.match_score, a.status, a.created_at,
              u.id AS candidate_id, u.full_name, u.email, u.role,
              p.headline, p.skills_text, p.cv_s3_url, p.graduation_year
       FROM applications a
       JOIN users u ON a.candidate_id = u.id
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE a.job_id = $1
       ORDER BY a.match_score DESC`,
      [req.params.id]
    );
    res.json({ matches: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi lấy danh sách ứng viên', error: err.message });
  }
};

// POST /api/jobs/:id/apply - Ứng viên nộp đơn vào tin tuyển dụng
const applyJob = async (req, res) => {
  const jobId = req.params.id;
  const candidateId = req.user.id;

  try {
    const existing = await pool.query(
      'SELECT id FROM applications WHERE job_id = $1 AND candidate_id = $2',
      [jobId, candidateId]
    );

    if (existing.rows.length > 0) {
      const updated = await pool.query(
        `UPDATE applications SET status = 'applied' WHERE id = $1 RETURNING *`,
        [existing.rows[0].id]
      );
      return res.json({ message: 'Đã xác nhận ứng tuyển thành công', application: updated.rows[0] });
    }

    const scoreRes = await pool.query(
      `SELECT ROUND((1 - (j.embedding <=> p.embedding))::numeric, 4) AS match_score
       FROM jobs j, profiles p
       WHERE j.id = $1 AND p.user_id = $2 AND j.embedding IS NOT NULL AND p.embedding IS NOT NULL`,
      [jobId, candidateId]
    );
    const matchScore = scoreRes.rows.length > 0 ? scoreRes.rows[0].match_score : null;

    const inserted = await pool.query(
      `INSERT INTO applications (job_id, candidate_id, match_score, status)
       VALUES ($1, $2, $3, 'applied')
       RETURNING *`,
      [jobId, candidateId, matchScore]
    );

    res.status(201).json({ message: 'Ứng tuyển thành công', application: inserted.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi khi ứng tuyển', error: err.message });
  }
};
// GET /api/jobs/applications/me - Ứng viên xem lịch sử ứng tuyển & trạng thái
const getMyApplications = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id AS application_id, a.job_id, a.match_score, a.status, a.created_at,
              j.title, j.company_name, j.required_skills, j.description
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.candidate_id = $1
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    res.json({ applications: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải lịch sử ứng tuyển', error: err.message });
  }
};

// PATCH /api/jobs/applications/:applicationId/status - Nhà tuyển dụng cập nhật trạng thái ứng viên
const updateApplicationStatus = async (req, res) => {
  const { applicationId } = req.params;
  const { status } = req.body;
  const allowedStatuses = ['notified', 'applied', 'accepted', 'rejected'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: 'Trạng thái không hợp lệ (chỉ chấp nhận: notified, applied, accepted, rejected)' });
  }

  try {
    // Kiểm tra quyền sở hữu tin tuyển dụng của employer hiện tại
    const checkOwner = await pool.query(
      `SELECT a.id, j.employer_id
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.id = $1`,
      [applicationId]
    );

    if (checkOwner.rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }
    if (checkOwner.rows[0].employer_id !== req.user.id) {
      return res.status(403).json({ message: 'Bạn không có quyền cập nhật hồ sơ của tin tuyển dụng này' });
    }

    const updated = await pool.query(
      `UPDATE applications SET status = $1 WHERE id = $2 RETURNING *`,
      [status, applicationId]
    );

    res.json({ message: 'Cập nhật trạng thái thành công', application: updated.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Lỗi cập nhật trạng thái ứng viên', error: err.message });
  }
};

module.exports = {
  createJob,
  getAllJobs,
  getRecommendedJobs,
  getJobMatches,
  applyJob,
  getMyApplications,
  updateApplicationStatus,
};
