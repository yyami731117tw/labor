# 勞務報酬表單系統（Next.js + Prisma）

此專案已將您原本 Canva 的表單邏輯改為完整可部署架構，並支援以下功能：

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

## 本機啟動

1. 安裝依賴

```bash
npm install
```

2. 設定環境變數

```bash
cp .env.example .env
```

並填入：

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require"
```

3. 同步資料庫 schema

```bash
npm run db:push
```

4. 啟動開發環境

```bash
npm run dev
```

## API

- `GET /api/settings`: 讀取表單設定
- `PUT /api/settings`: 更新表單設定
- `GET /api/submissions`: 讀取所有提交資料
- `POST /api/submissions`: 新增提交資料（含圖片 base64）

## GitHub + Vercel 部署

1. 推上 GitHub

```bash
git add .
git commit -m "feat: labor receipt upload system with database"
git push
```

2. 在 Vercel 匯入此 GitHub repository
3. 建立 Postgres（可用 Vercel Postgres 或 Neon）
4. 在 Vercel 專案設定 `Environment Variables` 新增 `DATABASE_URL`
5. 重新部署

## 首次上線資料庫初始化

可在本機先執行一次：

```bash
npm run db:push
```

若要在 CI/CD 控制 migration，請改用：

```bash
npm run db:migrate
```

## 注意事項

- 圖片目前以壓縮後 `base64` 存於 PostgreSQL，適合中小量資料。
- 若後續資料量變大，建議改為：圖片存物件儲存（如 Vercel Blob/S3），資料庫只存 URL。
