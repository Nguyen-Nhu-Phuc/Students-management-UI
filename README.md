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
