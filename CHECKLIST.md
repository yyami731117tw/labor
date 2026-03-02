# 上線檢核清單

在從 Git 直接上線（Vercel / Netlify）前，請依序完成以下檢查以確保服務安全與可用：

必做
- 將 repo 連到 Vercel/Netlify，並在專案設定加入以下環境變數：`AWS_REGION`、`S3_BUCKET`、`AWS_ACCESS_KEY_ID`、`AWS_SECRET_ACCESS_KEY`。
- 執行本地測試：
  - `npm install`
  - `npx vercel dev` 或 `npx netlify dev`
  - 測試 `GET /api/health`、`POST /api/submit`、`GET /api/submissions`
- S3 權限：建立最小權限 IAM policy（範例：`s3_policy.json`），並設定 CORS（允許你的網域）。
- 設定 custom domain 與 HTTPS（Vercel 會自動管理憑證）。

強烈建議
- 把 `VERCEL_TOKEN`、`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`、以及 AWS 憑證放入 GitHub Secrets，啟用自動部署（已包含 workflow 範例）。
- 設定 Sentry（環境變數 `SENTRY_DSN`），以便在 Serverless 環境收集錯誤。
- 設定 IAM key 輪換政策與最小權限原則。
- 設定日誌與告警（Sentry / Logflare / CloudWatch），以及備份流程（`scripts/s3_backup.sh`）。

測試指令範例
```bash
# local dev
npm install
npx vercel dev

# health
curl -s http://localhost:3000/api/health | jq

# submit (示例)
curl -X POST http://localhost:3000/api/submit \
  -H 'Content-Type: application/json' \
  -d '{"imageBase64":"data:image/png;base64,iVBORw0KG...","form":{"name":"測試"}}' | jq
```
