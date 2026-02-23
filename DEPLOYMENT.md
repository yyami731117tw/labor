# Dokploy 部署指南

本指南說明如何使用 Dokploy 快速部署勞務報酬簽領系統。

## 什麼是 Dokploy？

Dokploy 是一個開源的部署平台，使用 Docker 容器化技術，可以輕鬆部署應用程式到自己的伺服器或雲端環境。

**官方網站**: https://dokploy.com

## 前置條件

1. **擁有一個 Dokploy 實例**
   - 自行部署 Dokploy
   - 或使用 Dokploy Cloud

2. **專案上傳至 Git 倉庫**
   - GitHub, GitLab, Gitea 等

3. **伺服器資源**
   - 最少: 1 vCPU, 512MB RAM
   - 推薦: 2 vCPU, 1GB RAM

## 步驟 1: 準備專案

### 1.1 初始化 Git 倉庫
```bash
git init
git add .
git commit -m "Initial commit: Labour receipt system"
git remote add origin https://github.com/your-repo/labour-receipt-system.git
git push -u origin main
```

### 1.2 確保包含必要文件
確保專案根目錄包含:
- ✅ `Dockerfile`
- ✅ `docker-compose.yml`
- ✅ `dokploy.json`
- ✅ `server/package.json`
- ✅ `client/index.html`

## 步驟 2: 登入 Dokploy

1. 訪問你的 Dokploy Dashboard
2. 點擊左側菜單中的「Git Providers」
3. 連接你的 Git 服務（GitHub, GitLab, 等）

## 步驟 3: 建立新項目

### 3.1 進入專案管理
1. 在 Dokploy 中，點擊「Projects」
2. 點擊「+ New Project」

### 3.2 配置專案基本信息
- **Project Name**: 勞務報酬簽領系統
- **Description**: 線上表單系統，支援圖片上傳和資料管理
- **Git Repository**: 選擇你的倉庫

### 3.3 選擇部署方式
- 選擇 「Docker Compose」
- Dockerfile Path: `./Dockerfile`
- Docker Compose Path: `./docker-compose.yml`

## 步驟 4: 配置環境變數

在部署配置中新增環境變數:

| 變數名 | 值 | 說明 |
|-------|-----|------|
| PORT | 3000 | 應用埠口 |
| NODE_ENV | production | 環境模式 |

## 步驟 5: 配置資料持久化

### 5.1 新增 Volumes（數據卷）

在 Dokploy 中新增以下數據卷:

| Source | Target | Read Only |
|--------|--------|-----------|
| uploads | /app/server/uploads | No |
| data.sqlite | /app/server/data.sqlite | No |

這將確保:
- 上傳的圖片不會在容器重啟時丟失
- SQLite 資料庫持久存儲

### 5.2 設定數據卷類型
- 選擇「Bind Mount」（綁定掛載）
- 選擇「Named Volume」或指定本地路徑

## 步驟 6: 配置網路和埠口

### 6.1 端口映射
- Container Port: 3000
- Published Port: 3000
- Protocol: TCP

### 6.2 配置域名（可選）
- 在 Dokploy 中設定反向代理
- 指向 `localhost:3000` 或應用容器 IP

## 步驟 7: 設定健康檢查

在 Dokploy 中配置健康檢查:

| 設定項 | 值 |
|-------|-----|
| Health Check Path | /health |
| Interval | 30s |
| Timeout | 10s |
| Retries | 3 |
| Start Period | 40s |

## 步驟 8: 部署

### 8.1 啟動部署
1. 點擊「Deploy」按鈕
2. 等待構建和部署完成
3. 查看部署日誌

### 8.2 確認部署成功
```bash
# 查看運行中的容器
docker ps

# 查看應用日誌
docker logs labour-receipt-system

# 測試應用
curl http://localhost:3000/health
```

## 步驟 9: 配置備份和監控

### 9.1 自動備份
在 Dokploy 中設定:
- 定期備份數據卷
- 設定備份保留日期

### 9.2 監控
- 啟用 Dokploy 默認監控
- 設定告警通知

## 部署後使用

### 訪問應用
```
http://your-domain.com:3000
或
http://your-server-ip:3000
```

### 首次登入
1. 進入「後台管理」
2. 設定公司名稱、服務內容等
3. 保存設定

### 查看提交記錄
- 在後台管理面板查看
- 匯出 CSV 報告

## 常見問題

### Q: 如何重新啟動應用？
A: 在 Dokploy 中點擊「Restart」按鈕

### Q: 如何查看應用日誌？
A: Dokploy Dashboard 中的「Logs」標籤

### Q: 如何更新應用？
A: 推送代碼到 Git → Dokploy 自動重新部署

### Q: 如何訪問資料庫？
A: 通過 SSH 連接到伺服器，使用 SQLite 工具存取

```bash
sqlite3 /path/to/data.sqlite
```

### Q: 如何增加伺服器資源？
A: 在 Dokploy 中修改容器的 CPU 和內存限制

## 性能優化

### 1. 啟用 Gzip 壓縮
在 Nginx 或反向代理中設定:
```nginx
gzip on;
gzip_types text/plain text/css application/json;
```

### 2. 設定 CDN（可選）
- 使用 Cloudflare 或其他 CDN
- 緩存靜態資源

### 3. 調整資料庫性能
```bash
# SQLite 優化
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
```

## 成本估計

### Dokploy Cloud（推薦）
- 起價: $5-20/月
- 包含託管服務

### 自行部署
- 伺服器成本: 依據選擇的提供商
- VPS 起價: $5-10/月

## 技術支援

- **Dokploy 文檔**: https://dokploy.com/docs
- **GitHub Issues**: 提交 Issue
- **社區論壇**: Dokploy 社區

## 下一步

1. ✅ 成功部署應用
2. ⏳ 配置自定義域名
3. ⏳ 設定 SSL 證書
4. ⏳ 配置備份策略
5. ⏳ 優化性能

---

**最後更新**: 2024-01-01
