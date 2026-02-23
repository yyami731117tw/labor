# 快速開始指南

## ⚡ 5 分鐘快速啟動

### 步驟 1: 準備環境
```bash
# 確保已安裝 Node.js >= 18
node --version

# 進入專案目錄
cd 線上勞務報酬簽領
```

### 步驟 2: 安裝依賴
```bash
cd server
npm install
```

### 步驟 3: 啟動應用
```bash
npm start
```

### 步驟 4: 訪問應用
打開瀏覽器，訪問: **http://localhost:3000**

## 📋 功能演示

### 填寫表單
1. 進入「填寫表單」頁面
2. 填入個人信息（姓名、身分證、電話等）
3. 上傳身分證正反面（自動添加浮水印）
4. 上傳存摺封面
5. 在簽名欄簽名
6. 預覽表單
7. 確認送出

### 查看後台
1. 點擊「後台管理」
2. 配置公司名稱、服務內容等
3. 查看所有提交的表單
4. 點擊表單卡片查看詳情
5. 匯出 PDF 或 CSV

## 🔧 常用命令

### 開發模式（自動重新載入）
```bash
cd server
npm run dev
```

### 查看資料庫狀態
```bash
./check-db.sh
```

### 使用 Docker 運行
```bash
docker-compose up -d
```

### 查看日誌
```bash
docker-compose logs -f
```

### 停止服務
```bash
docker-compose down
```

## 📁 重要文件說明

| 檔案 | 說明 |
|------|------|
| `client/index.html` | 前端應用 |
| `server/index.js` | Express 後端應用 |
| `server/data.sqlite` | SQLite 資料庫（自動生成） |
| `server/config.json` | 系統配置（自動生成） |
| `server/uploads/` | 上傳的圖片目錄 |
| `Dockerfile` | Docker 鏡像配置 |
| `docker-compose.yml` | Docker Compose 配置 |

## 🔑 主要功能

### ✅ 前端功能
- 響應式表單設計
- 實時金額計算
- 圖片上傳和預覽
- 簽名板功能
- 表單驗證

### ✅ 後端功能
- RESTful API
- SQLite 資料庫
- 圖片存儲
- CSV 匯出
- 統計資訊

## 🚀 部署到 Dokploy

### 快速部署
1. 將代碼推送到 Git
2. 在 Dokploy 中新建項目
3. 連接 Git 倉庫
4. 點擊部署

詳見 `DEPLOYMENT.md`

## 📝 初始配置

使用後台管理進行以下配置:

```json
{
  "company_name": "公司名稱",
  "service_content": "服務內容描述",
  "minimum_wage": 29500,
  "show_amount": true,
  "show_bank": true
}
```

## 🐛 故障排除

### 無法連接 localhost:3000
```bash
# 檢查是否已啟動
curl http://localhost:3000/health

# 檢查埠口是否被佔用
lsof -i :3000
```

### npm install 失敗
```bash
# 清理 npm 緩存
npm cache clean --force

# 重新安裝
npm install
```

### 資料庫錯誤
```bash
# 刪除損壞的資料庫
rm server/data.sqlite

# 重新啟動（會自動重建資料庫）
npm start
```

## 📞 獲得幫助

- 查看 `README.md` 瞭解更多
- 查看 `DEPLOYMENT.md` 瞭解部署
- 檢查應用日誌了解錯誤

## ✨ 下一步

1. ✅ 成功運行應用
2. ⏳ 自訂公司信息
3. ⏳ 測試表單提交
4. ⏳ 檢查資料存儲
5. ⏳ 部署到生產環境

---

**祝你使用愉快！** 🎉
