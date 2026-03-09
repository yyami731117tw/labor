# 勞務報酬表單系統（Next.js + Prisma）

此專案已將 Canva 表單邏輯改為完整可部署架構，並支援以下功能：

- 前台填寫勞務報酬收據
- 後台管理提交資料與表單設定
- 身分證正反面自動浮水印
- 存摺、身分證、簽名檔存入資料庫
- 預覽與列印 PDF

## 技術架構

- Frontend: Next.js App Router + Tailwind CSS
- Backend API: Next.js Route Handlers
- Database: PostgreSQL
- ORM: Prisma
- Deployment: GitHub + Vercel

## 🚀 快速開始（本機開發）

### 1. 安裝依賴

```bash
cd web
npm install
```

### 2. 設定環境變數

```bash
cp .env.example .env
```

編輯 `.env` 並填入 PostgreSQL 連線字串，或保持 SQLite（開發時）。

### 3. 初始化資料庫

```bash
npm run db:push
```

### 4. 啟動開發伺服器

```bash
npm run dev
```

開啟 http://localhost:3000

## 📋 功能說明

### 前台表單
- 個人資料：姓名、身分證、電話、地址
- 銀行帳戶：銀行名稱、分行、帳號、戶名、存摺上傳
- 勞務內容：金額、所得類別、自動扣稅計算
- 身分證上傳：正反面自動加浮水印
- 簽名：Canvas 簽名版
- 預覽與 PDF 列印

### 後台管理
- 系統設定：公司名稱、勞務內容、基本工資、欄位顯示設定
- 資料管理：查看所有提交、檢視詳情、匯出 PDF

## 🌐 部署到 Vercel

詳見 [DEPLOYMENT.md](./DEPLOYMENT.md)

快速步驟：
1. `git push` 到 GitHub
2. Vercel 連接 GitHub repository
3. 設定 PostgreSQL 資料庫連線字串為環境變數
4. 部署完成！

## 📁 專案結構

```
web/
├── src/
│   ├── app/
│   │   ├── page.tsx              # 主要表單 + 後台管理 UI
│   │   ├── api/
│   │   │   ├── settings/         # API: 讀寫設定
│   │   │   └── submissions/      # API: 讀寫提交資料
│   │   └── layout.tsx            # 根佈局
│   └── lib/
│       ├── prisma.ts             # Prisma 單例
│       └── defaults.ts           # 預設配置
├── prisma/
│   ├── schema.prisma             # 資料庫 schema
│   └── dev.db                    # 本機開發資料庫
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.ts
├── vercel.json                   # Vercel 部署設定
└── DEPLOYMENT.md                 # 詳細部署指南
```

## 🔌 API 端點

### 設定 API
- `GET /api/settings` - 取得表單設定
- `PUT /api/settings` - 更新表單設定

### 提交 API
- `GET /api/submissions` - 取得所有提交（後台）
- `POST /api/submissions` - 新增提交（含圖片 base64）

## ⚙️ 環境變數

```env
# PostgreSQL 連線字串
DATABASE_URL="postgresql://user:password@host:5432/dbname?sslmode=require"
```

## 注意事項

- 圖片目前以壓縮後 `base64` 存於 PostgreSQL（短期可用）
- 若資料量變大，建議改為上傳到 Vercel Blob 或 S3
- 後台管理目前無登入保護，建議添加 NextAuth

## 📚 參考文件

- [Vercel 部署指南](./DEPLOYMENT.md)
- [Next.js 文件](https://nextjs.org/docs)
- [Prisma 文件](https://www.prisma.io/docs)
