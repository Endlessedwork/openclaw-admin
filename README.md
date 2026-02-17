# Openclaw Manager

แดชบอร์ดจัดการ [OpenClaw Gateway](https://docs.openclaw.ai/) — จัดการ agents, channels, models, logs, memory, cron jobs และ health monitoring

## ความต้องการของระบบ

- **Node.js** 18.x หรือ 20.x (แนะนำ 20 LTS)
- **OpenClaw Gateway** ต้องรันอยู่เพื่อเชื่อมต่อ (port 18789)
- **pnpm** หรือ **npm**

---

## การติดตั้งบน Ubuntu

### 1. ติดตั้ง Node.js 20 LTS

```bash
# ใช้ NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# ตรวจสอบ
node -v   # v20.x.x
npm -v
```

### 2. ติดตั้ง build tools (สำหรับ better-sqlite3)

```bash
sudo apt-get update
sudo apt-get install -y build-essential python3
```

### 3. โคลนและติดตั้ง dependencies

```bash
git clone https://github.com/Endlessedwork/openclaw-admin.git
cd openclaw-admin

# ใช้ pnpm (แนะนำ)
pnpm install

# หรือ npm
npm install
```

### 4. ตั้งค่า Environment

```bash
cp .env.example .env
# แก้ไข .env ตามค่าที่ใช้จริง
```

ตัวแปรที่ต้องตั้งค่า:

| ตัวแปร | บังคับ | ค่าเริ่มต้น | คำอธิบาย |
|--------|--------|-------------|----------|
| `GATEWAY_TOKEN` | ✅ | - | Token สำหรับเชื่อมต่อ Gateway |
| `MANAGER_AUTH_TOKEN` | ✅ | - | Token สำหรับเข้าถึงแดชบอร์ด |
| `GATEWAY_URL` | - | `ws://127.0.0.1:18789` | WebSocket URL ของ Gateway |
| `DATABASE_URL` | - | `file:./data/manager.db` | path ของ SQLite |
| `ENCRYPTION_KEY` | - | - | 32-byte hex สำหรับเข้ารหัส credentials |

### 5. สร้างฐานข้อมูล

```bash
pnpm db:push
# หรือ npm run db:push
```

### 6. รัน Development Server

```bash
pnpm dev
# หรือ npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000)

### 7. Production Build

```bash
pnpm build
pnpm start
```

---

## สคริปต์ที่มี

| คำสั่ง | คำอธิบาย |
|--------|----------|
| `pnpm dev` | รัน development server |
| `pnpm build` | สร้าง production build |
| `pnpm start` | รัน production server |
| `pnpm db:push` | สร้าง/อัปเดต schema ในฐานข้อมูล |
| `pnpm db:studio` | เปิด Drizzle Studio สำหรับดูข้อมูล |
| `pnpm test` | รัน unit tests |

---

## โครงสร้างหลัก

- **Gateway** — ต้องรัน OpenClaw Gateway ก่อน (ดู [docs.openclaw.ai](https://docs.openclaw.ai/))
- **Manager** — แอปนี้เป็นแดชบอร์ดจัดการ ไม่ใช่ตัวรัน agents โดยตรง
- **Database** — SQLite สำหรับ preferences, audit logs, alert rules

ดูรายละเอียดใน [docs/architecture.md](docs/architecture.md)
