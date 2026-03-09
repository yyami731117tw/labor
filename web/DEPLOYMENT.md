# 勞務報酬系統 - Vercel 部署指南

## 前置要求
- GitHub 帳號
- Vercel 帳號（可用 GitHub 登入）
- PostgreSQL 資料庫（推薦 Vercel Postgres 或 Neon）

## 部署步驟

### 1️⃣ **檢查 Git 狀態**
```bash
cd "/Users/linshengting/Desktop/線上勞務報酬簽領/web"
git status
```

### 2️⃣ **提交變更到 GitHub**
```bash
git add .
git commit -m "chore: prepare for Vercel deployment with PostgreSQL"
git push origin main
```

### 3️⃣ **在 Vercel 連接 GitHub**

進入 [vercel.com](https://vercel.com):
1. 點擊「Add New...」→「Project」
2. 連接 GitHub repository: `labor`
3. 選擇 root directory: `web`
4. 不設定 build commands（使用 vercel.json）

### 4️⃣ **設定環境變數**

在 Vercel Project Settings → Environment Variables，新增：

```
DATABASE_URL=postgresql://[user]:[password]@[host]:5432/[database]?sslmode=require
```

#### 推薦資料庫方案：

**方案 A: Vercel Postgres** (最簡單)
1. 在 Vercel Dashboard 點「Storage」→「Create Database」→「Postgres」
2. 自動產生的 `DATABASE_URL` 複製到環境變數

**方案 B: Neon** (免費額度豐富)
1. 進入 [console.neon.tech](https://console.neon.tech)
2. 建立 Project
3. 複製 Connection String 作為 `DATABASE_URL`

**方案 C: Railway** (便宜)
1. 進入 [railway.app](https://railway.app)
2. 新建 PostgreSQL 專案
3. 複製編密後的連線字串

### 5️⃣ **部署**

在 Vercel Dashboard 中：
1. 在「Deployments」標籤點「Deploy」
2. 等待部署完成（約 2-3 分鐘）
3. 首次部署會自動執行 `npm run build` 和 `prisma db push`

### 6️⃣ **驗證部署**

部署完成後測試：
1. 進入 Vercel 提供的 `.vercel.app` 網域
2. 測試表單提交
3. 驗證後台管理功能
4. 檢查資料庫是否有資料寫入

## ⚠️ 常見問題

### 問題：部署失敗顯示「Database error」
**解決方案：**
- 確認 `DATABASE_URL` 環境變數已設正確
- 確認 Postgres 伺服器允許遠端連接
- 檢查防火牆設定

### 問題：Prisma migrate 超時
**解決方案：**
- 在 vercel.json 增加 `--skip-generate` 標籤
- 確保資料庫連線穩定

### 問題：圖片上傳後無法顯示
**解決方案：**
- 這是正常的，因為圖片以 base64 存在資料庫
- 若要修改為上傳到 Cloud Storage，詳見下方章節

## 🚀 後續優化建議

### 改用 Cloud Storage 存圖片
目前圖片以 base64 存在 PostgreSQL，適合短期使用。

若要改為上傳到雲端：
1. **Vercel Blob**：最簡單，整合度最高
   - 安裝：`npm install @vercel/blob`
   - 修改 `/api/submissions/route.ts` 改用 Blob API

2. **AWS S3**：成本最低
3. **Cloudinary**：圖片處理最強大

### 添加身份驗證
後台管理目前無登入保護，建議添加 NextAuth：
```bash
npm install next-auth
```

## 📞 支持連結
- Vercel 文件：https://vercel.com/docs
- Prisma 文件：https://www.prisma.io/docs
- Next.js 文件：https://nextjs.org/docs