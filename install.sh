#!/bin/bash

# 勞務報酬簽領系統 - 快速啟動腳本

set -e

echo "🚀 開始安裝勞務報酬簽領系統..."
echo ""

# 檢查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未偵測到 Node.js，請先安裝 Node.js >= 18.0.0"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"
echo ""

# 進入 server 目錄
cd server

# 清除舊的 node_modules 和 npm 緩存（可選）
if [ "$1" == "--clean" ]; then
    echo "🧹 清理舊的依賴..."
    rm -rf node_modules package-lock.json
    npm cache clean --force
fi

# 安裝依賴
echo "📦 安裝 npm 依賴..."
npm install

echo ""
echo "✅ 安裝完成！"
echo ""
echo "💡 使用方式："
echo "  • 開發模式: npm run dev"
echo "  • 正式模式: npm start"
echo "  • 使用 Docker: docker-compose up -d"
echo ""
