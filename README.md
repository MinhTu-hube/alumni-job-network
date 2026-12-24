# Alumni and Job Network with Candidate Matching

Đồ án môn học – Sinh viên thực hiện: **Hà Minh Tú (MSSV: 25110388)**

## Công nghệ sử dụng
- **Frontend:** Next.js (App Router), Tailwind CSS, Lucide React
- **Backend:** Node.js (Express), JWT Authentication
- **Database & AI:** PostgreSQL (`pgvector`), Transformers (`Xenova/all-MiniLM-L6-v2` sinh vector 384 chiều)
- **Cloud (AWS Learner Lab):** Amazon RDS, Amazon S3 (lưu trữ CV), Amazon SNS (gửi email thông báo)

## Cấu trúc thư mục
- `backend/` – RESTful API, xử lý AI matching, tích hợp S3 & SNS
- `frontend/` – Giao diện Next.js (`/`, `/login`, `/register`, `/profile`, `/jobs`, `/employer`)
- `docs/` – Sơ đồ kiến trúc, ERD và `schema.sql`

## Hướng dẫn chạy Live Demo (AWS Learner Lab)
1. **Cập nhật thông tin xác thực AWS Learner Lab:**
   - Start Lab trên AWS Academy, copy `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` vào `backend/.env` (dựa trên `backend/.env.example`).
   - Kiểm tra kết nối RDS (`pgvector`), bucket S3 và `SNS_TOPIC_ARN`.
2. **Khởi động Backend:**
   ```bash
   cd backend
   npm install
   npm start