# 勞務報酬領款收據線上簽領系統

一個完整的線上表單系統，用於收集勞務報酬領款收據，支援圖片上傳、浮水印、PDF匯出，以及完整的資料庫存儲。

## 🎯 功能特性

### 用戶端功能
- ✅ 響應式設計（Desktop & Mobile）
- ✅ 實時金額計算和扣款預覽
- ✅ 簽名板功能
- ✅ 圖片上傳和自動浮水印
- ✅ 表單預覽和PDF匯出
- ✅ 表單驗證

### 後台功能
- ✅ 系統設定管理
- ✅ 已提交資料查詢
- ✅ 資料詳情查看
- ✅ CSV報告匯出
- ✅ 資料狀態管理

### 技術特性
- ✅ SQLite 資料庫存儲
- ✅ Base64 圖片存儲在資料庫
- ✅ 自動浮水印處理
- ✅ RESTful API
- ✅ CORS 支援
- ✅ Docker 容器化
- ✅ Dokploy 一鍵部署

## 📋 系統需求

### 本地開發
- Node.js >= 18.0.0
- npm 或 yarn
- 2GB 以上磁碟空間

### 部署環境
- Docker
- Docker Compose（可選）
- Dokploy（推薦）

## 🚀 快速開始

### 本地開發

1. **複製項目**
```bash
git clone <repository-url>
cd 線上勞務報酬簽領
```

2. **安裝依賴**
```bash
cd server
npm install
```

3. **啟動開發服務器**
```bash
npm run dev
```

服務器將在 `http://localhost:3000` 啟動

### 本地測試

1. **使用 npm start**
```bash
cd server
npm start
```

2. **打開瀏覽器**
訪問 `http://localhost:3000`

## 🐳 Docker 部署

### 使用 Docker Compose

```bash
# 構建並啟動服務
docker-compose up -d

# 查看日誌
docker-compose logs -f

# 停止服務
docker-compose down
```

### 使用 Docker 直接運行

```bash
# 構建鏡像
docker build -t labour-receipt-system .

# 運行容器
docker run -d \
  -p 3000:3000 \
  -v $(pwd)/server/uploads:/app/server/uploads \
  -v $(pwd)/server/data.sqlite:/app/server/data.sqlite \
  --name labour-receipt \
  labour-receipt-system

# 查看日誌
docker logs -f labour-receipt

# 停止容器
docker stop labour-receipt
docker rm labour-receipt
```

## 🌐 Dokploy 部署

### 快速部署（推薦）

1. **登入 Dokploy**
   - 訪問你的 Dokploy 實例
   - 進入 Dashboard

2. **建立新項目**
   - 點擊「New Project」
   - 連接 Git 倉庫或選擇本地導入

3. **配置服務**
   - 選擇 Docker Compose 模式
   - 上傳 `docker-compose.yml` 和 `Dockerfile`

4. **設定環境變數**
   - PORT: 3000
   - NODE_ENV: production

5. **配置數據持久化**
   - 新增 Volume：
     - Source: `uploads` → Target: `/app/server/uploads`
     - Source: `data.sqlite` → Target: `/app/server/data.sqlite`

6. **部署**
   - 點擊「Deploy」按鈕
   - 等待部署完成

### 高級配置

編輯 `dokploy.json` 自訂部署參數：

```json
{
  "projectName": "勞務報酬簽領系統",
  "restartPolicy": "unless-stopped",
  "resources": {
    "limits": {
      "cpus": "1",
      "memory": "512m"
    }
  }
}
```

## 📁 項目結構

```
線上勞務報酬簽領/
├── server/
│   ├── index.js           # Express 服務器
│   ├── package.json       # Node 依賴配置
│   ├── data.sqlite        # SQLite 資料庫
│   ├── uploads/           # 上傳的圖片
│   └── config.json        # 系統配置（自動生成）
├── client/
│   └── index.html         # 前端應用
├── Dockerfile             # Docker 鏡像配置
├── docker-compose.yml     # Docker Compose 配置
├── dokploy.json          # Dokploy 部署配置
└── README.md             # 本文件
```

## 🔌 API 文檔

### 配置管理

**獲取配置**
```
GET /api/config
```

**更新配置**
```
POST /api/config
Content-Type: application/json

{
  "company_name": "公司名稱",
  "service_content": "服務內容",
  "minimum_wage": 29500,
  "show_amount": true,
  "show_bank": true
}
```

### 提交管理

**提交表單**
```
POST /api/submit
Content-Type: application/json

{
  "name": "姓名",
  "idNumber": "身分證",
  "phone": "電話",
  "permanentAddress": "戶籍地址",
  "mailingAddress": "通訊地址",
  "bankName": "銀行",
  "branchName": "分行",
  "accountNumber": "帳號",
  "accountHolder": "戶名",
  "totalAmount": 50000,
  "incomeType": "50",
  "taxDeduction": 5000,
  "healthInsurance": 1055,
  "netAmount": 43945,
  "status": "pending",
  "submittedAt": "2024-01-01T12:00:00Z",
  "images": {
    "idFrontImage": "data:image/jpeg;base64,...",
    "idBackImage": "data:image/jpeg;base64,...",
    "passbookImage": "data:image/jpeg;base64,...",
    "signatureImage": "data:image/png;base64,..."
  }
}
```

**獲取所有提交**
```
GET /api/submissions
```

**獲取單個提交**
```
GET /api/submissions/:id
```

**更新提交狀態**
```
PATCH /api/submissions/:id
Content-Type: application/json

{
  "status": "completed"
}
```

**刪除提交**
```
DELETE /api/submissions/:id
```

**匯出 CSV**
```
GET /api/export/csv
```

**獲取統計信息**
```
GET /api/stats
```

## 💾 資料庫結構

### submissions 表
存儲所有提交記錄

| 欄位 | 類型 | 說明 |
|------|------|------|
| id | INTEGER | 主鍵 |
| name | TEXT | 姓名 |
| idNumber | TEXT | 身分證號 |
| phone | TEXT | 電話 |
| permanentAddress | TEXT | 戶籍地址 |
| mailingAddress | TEXT | 通訊地址 |
| bankName | TEXT | 銀行名稱 |
| branchName | TEXT | 分行名稱 |
| accountNumber | TEXT | 帳號 |
| accountHolder | TEXT | 戶名 |
| totalAmount | REAL | 總金額 |
| incomeType | TEXT | 所得類別 |
| taxDeduction | REAL | 扣稅金額 |
| healthInsurance | REAL | 健保金額 |
| netAmount | REAL | 淨額 |
| status | TEXT | 狀態 |
| submittedAt | DATETIME | 提交時間 |
| created_at | DATETIME | 建檔時間 |
| updated_at | DATETIME | 更新時間 |

### submission_images 表
存儲與提交相關的圖片

| 欄位 | 類型 | 說明 |
|------|------|------|
| id | INTEGER | 主鍵 |
| submission_id | INTEGER | 參考 submissions |
| image_type | TEXT | 圖片類型（身分證正面、身分證背面等） |
| file_path | TEXT | 文件路徑 |
| base64_data | LONGTEXT | Base64 編碼的圖片數據 |
| file_size | INTEGER | 文件大小 |
| created_at | DATETIME | 上傳時間 |

## ⚙️ 環境變數

創建 `.env` 文件（參考 `.env.example`）：

```bash
PORT=3000
NODE_ENV=production
```

## 🔒 安全考慮

- ✅ CORS 保護
- ✅ 輸入驗證
- ✅ SQL 參數化查詢
- ✅ 文件大小限制（10MB）
- ✅ Base64 圖片存儲避免直接文件訪問

## 📊 性能優化

- ✅ 圖片自動壓縮
- ✅ 數據庫索引優化
- ✅ 連接池管理
- ✅ 靜態文件緩存

## 🐛 故障排除

### 無法連接數據庫
```bash
# 檢查 SQLite 數據庫文件
ls -la server/data.sqlite

# 刪除損壞的數據庫並重新啟動
rm server/data.sqlite
npm start
```

### 上傳目錄權限問題
```bash
# 確保上傳目錄有寫入權限
chmod -R 755 server/uploads
```

### Docker 容器無法啟動
```bash
# 查看詳細日誌
docker-compose logs labour-receipt-system

# 重建鏡像
docker-compose up -d --build
```

## 📝 主要更新日誌

### v1.0.0 (2024-01-01)
- ✅ 完整的表單系統
- ✅ 圖片上傳和浮水印
- ✅ SQLite 資料庫
- ✅ Docker 部署支援
- ✅ Dokploy 集成

## 📄 許可證

ISC License

## 👥 貢獻

歡迎提交 Issue 和 Pull Request

## 📞 支援

如有問題，請提交 GitHub Issue 或聯繫技術支援

---

**最後更新**: 2024-01-01
