# Vercel 部署與 CI 範例（簡潔步驟）

此檔提供把專案部署到 Vercel（或用相同方式部署到 Netlify）的快速步驟，以及一個 GitHub Actions 範例用於自動化部署。

先決條件
- 已有 Vercel 帳號（https://vercel.com）。
- 若要自動部署，請在 GitHub repository 設定 Secrets：`VERCEL_TOKEN`、`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`，以及 AWS/S3 用的 `AWS_ACCESS_KEY_ID`、`AWS_SECRET_ACCESS_KEY`、`AWS_REGION`、`S3_BUCKET`。

快速部署（建議：Vercel UI 連結 Git repo）
1. 登入 Vercel，點選 "New Project"，選擇你的 GitHub repository。Vercel 會自動偵測 `public/` 與 `api/`。
2. 在 Project Settings -> Environment Variables 中加入：
   - `AWS_REGION`、`AWS_ACCESS_KEY_ID`、`AWS_SECRET_ACCESS_KEY`、`S3_BUCKET`
3. 部署後，Vercel 會把 `public/` 當作靜態資產、`api/` 裡的檔案視為 Serverless 函數。

本地測試（使用 Vercel CLI）
```bash
npx vercel dev
```
這會在本機啟動 dev server，靜態檔與 API 路由會模擬 Vercel 環境。

建議的 `vercel.json`（已包含在 repo）會將 `/api/*` 路由保留為函數，其他路徑回退到 `index.html`，適合 SPA：

```json
{
  "version": 2,
  "builds": [
    { "src": "package.json", "use": "@vercel/node" },
    { "src": "public/**/*", "use": "@vercel/static" }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "/api/$1" },
    { "src": "/(.*)", "dest": "/index.html" }
  ]
}
```

GitHub Actions 自動部署範例（可選）
1. 在 GitHub repository 的 `Settings -> Secrets` 裡新增：`VERCEL_TOKEN`、`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`、以及 AWS 相關的 `AWS_*` 與 `S3_BUCKET`。
2. 新增下列 workflow（`.github/workflows/vercel-deploy.yml`）：

```yaml
name: Deploy to Vercel
on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          AWS_REGION: ${{ secrets.AWS_REGION }}
          S3_BUCKET: ${{ secrets.S3_BUCKET }}
```

測試 API
- `GET /api/health` 應回傳狀態 OK。
- `POST /api/submit` 可在本地用 `npx vercel dev` 測試，或部署後以 `curl` 測試。

注意事項
- 若你使用 Netlify，`api/` 資料夾也會自動轉為 Functions，但語法差異（Node 版本、最大執行時間）請參考 Netlify 文件。
- 若改用 Cloudflare R2 + Workers，則需另外回寫 S3 部分（我可以幫忙）。
