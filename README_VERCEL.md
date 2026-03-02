# Vercel / Netlify Functions 部署說明

此範例把原本的 Workers API 改為相容 Vercel/Netlify 的 Serverless 函數，並以 S3 作為儲存（圖片與每筆 submissions 的 metadata 分別存成物件）。

需要的環境變數（在 Vercel / Netlify 設定）：
- `AWS_REGION`（例：ap-northeast-1）
- `S3_BUCKET`（目標 bucket 名稱）
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

部署步驟摘要：
1. 將這個 repo 連到 Vercel/Netlify（Git 直連）。
2. 安裝相依（Vercel 會自動安裝；亦可在本地執行 `npm install`）。
3. 在專案設定加入上方環境變數。確保 S3 有存寫權限。
4. 部署後，以下路徑為 API：
  - `GET /api/health`
  - `POST /api/submit`（JSON body 包含 `imageBase64` 與其他欄位）
  - `GET /api/submissions`

注意事項：
- Serverless 函數的冷啟動、執行時間限制與費率與 Edge Worker 不同；若要更低延遲可考慮 Cloudflare Workers + R2。
- 若不想使用 S3，可以改為 Supabase Storage、Cloudflare R2（需不同程式碼）或第三方物件儲存。
