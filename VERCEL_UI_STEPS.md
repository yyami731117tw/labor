# Vercel UI 操作逐步指引

1. 登入 Vercel（https://vercel.com）並進入 Dashboard。
2. 點 "New Project" → "Import Git Repository"，選擇你的 GitHub 倉庫。
3. 在 Import 設定頁面：
   - Framework Preset: 選 "Other"（或讓 Vercel 自動偵測）。
   - Build & Output Settings: 預設即可，`public/` 會自動被當作靜態資產；`api/` 內的檔案會被視為 Serverless Functions。
4. 點 "Environment Variables" 加入以下變數（Production 與 Preview 都要設定）：
   - `AWS_REGION` = 例如 `ap-northeast-1`
   - `S3_BUCKET` = 你的 S3 bucket 名稱
   - `AWS_ACCESS_KEY_ID`、`AWS_SECRET_ACCESS_KEY`
   - （選用）`SENTRY_DSN` = 你的 Sentry DSN
   - （選用）`MAX_UPLOAD_BYTES` = 5242880
5. 完成 Import，Vercel 會開始部署。（第一次建立完會顯示部署 log）
6. 部署後：在 Project → Domains，新增你的 Custom Domain（例如 `labor.yourdomain.com`），並追蹤 SSL 憑證狀態（Vercel 會自動申請）。
7. 若要自動化部署到 Production：在 GitHub repository 的 Settings → Secrets 新增 `VERCEL_TOKEN`、`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`，並使用我之前加入的 GitHub Actions workflow。

疑難排解
- 如果 `api/` 回 500 並顯示缺少 AWS 權限，檢查 Vercel Secrets 是否正確並可存取 S3。
- 若靜態頁面無法呈現，確認 `public/index.html` 在 repo 根的 `public/` 目錄內，並確認 `vercel.json` 中有正確的 routes。
