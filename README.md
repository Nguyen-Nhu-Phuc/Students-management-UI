# Students Management Frontend (PowerSchool VN — SIS)

Giao diện quản lý học sinh xây dựng bằng **Next.js 15 (App Router) + TypeScript + Tailwind CSS**, thiết kế theo bộ nhận diện **PowerSchool** (`powerschool.com` & PowerSchool SIS) và tích hợp đầy đủ với `Students-management-BE` (`/v1/api`).

## Yêu cầu & Cài đặt

1. Đảm bảo Backend (`Students-management-BE`) đang chạy tại `http://localhost:3000`.
2. Kiểm tra file `.env.local` (mặc định đã trỏ tới BE local):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000/v1/api
   ```
3. Cài đặt và khởi chạy Frontend trên port `3001`:
   ```bash
   npm install
   npm run dev
   ```
   Truy cập: **http://localhost:3001**

## Triển khai frontend lên Cloudflare Workers

Worker `schools` dùng địa chỉ `https://schools.<subdomain-tài-khoản>.workers.dev`. Wrangler sẽ hiển thị URL thực tế sau khi triển khai.

Triển khai Express và MySQL ở môi trường production trước, rồi cấu hình `NEXT_PUBLIC_API_URL` thành URL HTTPS của API, gồm đường dẫn `/v1/api`. Next.js đưa giá trị này vào bundle tại thời điểm build. Chỉ truyền URL công khai của API vào frontend. Giữ thông tin MySQL và JWT trong môi trường backend.

```bash
npm ci
npx wrangler login
NEXT_PUBLIC_API_URL=https://api.example.com/v1/api npm run cf:deploy
```

Thay URL ví dụ bằng URL API thực tế. Sau khi triển khai, mở đường dẫn `/login` trên URL Worker và kiểm tra đăng nhập bằng tài khoản kiểm thử.

## Các phân hệ chính

- **`/`** — Trang chủ giới thiệu hệ sinh thái phong cách PowerSchool
- **`/login`** — Đăng nhập tập trung (hỗ trợ khởi tạo tài khoản Admin đầu tiên)
- **`/admin/*`** — Cổng Quản trị viên (Dashboard, Học sinh + Import/Export Excel, Giáo viên, Khối lớp, Lớp học, Tổ bộ môn, Môn học, Phân bổ tiết, Thời khóa biểu, Sổ điểm điện tử, Cài đặt Loại điểm & Hạnh kiểm)
- **`/teacher/*`** — Cổng Giáo viên (Tổng quan, Lớp chủ nhiệm, Sổ điểm điện tử, Lịch giảng dạy, Hồ sơ)
- **`/student/*`** — Cổng Học sinh (Tổng quan, Bảng điểm & Biểu đồ GPA theo học kỳ, Thời khóa biểu, Hồ sơ)

## Lệnh kiểm thử

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Ngôn ngữ

Chọn **Tiếng Việt** hoặc **English** trên trang chủ, trang đăng nhập hoặc thanh đầu trang của cổng người dùng. Tiếng Việt là mặc định. Lựa chọn được lưu trong cookie trình duyệt và gửi đến API qua header `Accept-Language`.

Nội dung tiếng Việt dùng trực tiếp trong mã giao diện. Bản dịch tiếng Anh nằm trong `src/locales/en.json`. Giữ nguyên các tham số như `{0}`, `{1}` khi chỉnh bản dịch.
