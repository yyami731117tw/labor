# Cloudflare R2 + Workers 範例說明

此範例 (`workers/r2_api.js`) 為簡化示範，展示如何在 Worker 中把圖片與 metadata 寫入 R2。

部署方式（簡要）：
1. 安裝 wrangler v2。
```bash
npm install -g wrangler
```
2. 在 Cloudflare 上建立 R2 bucket，並在 `wrangler.toml` 中設定 `R2_BUCKET` 名稱。
3. 登入 wrangler 並發佈：
```bash
wrangler login
wrangler publish
```

注意
- `workers/r2_api.js` 是示例，用於展示 R2 的 put 操作；實際上要實作 list 或查詢時，請參考 Cloudflare R2 SDK/API 或維護一個 index 物件。
- 若需要把現有 S3 版本與 R2 版本都保留，我可以協助建立切換機制（透過環境變數）。
