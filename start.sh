#!/bin/bash

# 勞務報酬簽領系統 - 啟動腳本

echo "🚀 啟動勞務報酬簽領系統..."
echo ""

# 進入 server 目錄
cd "$(dirname "$0")/server"

# 檢查是否安裝了依賴
if [ ! -d "node_modules" ]; then
    echo "📦 偵測到未安裝依賴，現在安裝..."
    npm install
fi

echo ""
echo "🌐 啟動應用服務器..."
echo "訪問 http://localhost:3000"
echo "按 Ctrl+C 停止服務器"
echo ""

npm start
