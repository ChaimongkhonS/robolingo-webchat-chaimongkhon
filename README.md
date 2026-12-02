# Robolingo Webchat (LINE OA)

เว็บแชทสำหรับรับและตอบกลับข้อความจาก **LINE Official Account (LINE OA)** แบบ Real-time พัฒนาด้วย **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** และ **Supabase (PostgreSQL + Realtime)**

จัดทำโดย **Chaimongkhon Sopasuk** สำหรับแบบทดสอบ Robolingo Webchat

---

## Features

- **รับข้อความจาก LINE OA (Webhook):** ตรวจสอบ `x-line-signature` (HMAC-SHA256) ดึงชื่อและรูปโปรไฟล์ผู้ใช้จาก LINE Messaging API และบันทึกลงฐานข้อมูล
- **เลือก User และตอบกลับจาก Webchat:** แสดงรายชื่อผู้ใช้ที่ทักเข้ามา พร้อมรูปโปรไฟล์, ชื่อ, ข้อความล่าสุด, เวลา และจำนวนข้อความที่ยังไม่ได้อ่าน (Unread Badge) สามารถคลิกเลือกเพื่อตอบกลับไปยัง LINE ของผู้ใช้ได้ทันที
- **Real-time Updates:** อัปเดตข้อความใหม่และรายชื่อผู้ใช้แบบ Real-time ผ่าน Supabase Realtime (พร้อม Fallback Polling)
- **รองรับข้อความหลากหลาย:** แสดงผลข้อความตัวอักษร, สติกเกอร์ LINE (แสดงภาพสติกเกอร์จริง), และการแจ้งเตือนเมื่อได้รับรูปภาพหรือสื่ออื่น ๆ
- **Responsive UI:** ใช้งานได้ทั้งบนหน้าจอคอมพิวเตอร์และมือถือ พร้อมช่องค้นหาผู้ใช้

---

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons
- **Database & Realtime:** Supabase (PostgreSQL + Realtime)
- **Messaging:** LINE Messaging API (Webhook & Push Message API)
- **Hosting:** Vercel

---

## Setup Instructions

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/robolingo-webchat-chaimongkhon.git
cd robolingo-webchat-chaimongkhon
npm install
```

### 2. ตั้งค่าฐานข้อมูล Supabase

1. สร้างโปรเจกต์ใหม่บน [Supabase](https://supabase.com)
2. ไปที่ **SQL Editor** แล้วคัดลอกคำสั่งจากไฟล์ `supabase/schema.sql` ไปรัน เพื่อสร้างตาราง `line_users`, `messages` และเปิดใช้งาน Realtime
3. ไปที่ **Project Settings → API** แล้วคัดลอก:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`)

### 3. ตั้งค่า LINE Official Account (LINE OA)

1. สร้าง Messaging API Channel ใน [LINE Developers Console](https://developers.line.biz/console/)
2. คัดลอก `Channel secret` (`LINE_CHANNEL_SECRET`) จากแท็บ **Basic settings**
3. ออกและคัดลอก `Channel access token (long-lived)` (`LINE_CHANNEL_ACCESS_TOKEN`) จากแท็บ **Messaging API**
4. ใน **LINE Official Account Manager → Settings → Response settings**:
   - ปิด **Auto-reply messages**
   - เปิด **Webhooks**

### 4. ตั้งค่า Environment Variables

คัดลอกไฟล์ `.env.example` เป็น `.env.local` แล้วกรอกค่าให้ครบ:

```env
LINE_CHANNEL_SECRET=your_line_channel_secret
LINE_CHANNEL_ACCESS_TOKEN=your_line_channel_access_token
NEXT_PUBLIC_LINE_OA_URL=https://lin.ee/your_line_oa_id

NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 5. Run Development Server

```bash
npm run dev
```

เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

---

## Deployment on Vercel

1. Push โค้ดขึ้น Public GitHub Repository
2. Import โปรเจกต์เข้า [Vercel](https://vercel.com)
3. ใส่ Environment Variables ทั้งหมดใน **Vercel Project Settings → Environment Variables** แล้ว Deploy
4. นำ Webhook URL ของ Vercel ไปใส่ใน **LINE Developers Console → Messaging API → Webhook URL**:
   ```text
   https://<your-vercel-domain>/api/webhook/line
   ```
5. กด **Verify** (ต้องขึ้น `Success`) และเปิด **Use webhook**

---

## API Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/webhook/line` | `POST` | รับ Webhook Event จาก LINE Platform พร้อมตรวจสอบ Signature |
| `/api/users` | `GET` | ดึงรายชื่อ LINE Users เรียงตามเวลาข้อความล่าสุด |
| `/api/messages?userId=...` | `GET` | ดึงประวัติข้อความของ User ที่เลือก และรีเซ็ต Unread count |
| `/api/messages/send` | `POST` | ส่งข้อความจาก Webchat ไปยัง LINE User ผ่าน Push Message API |
