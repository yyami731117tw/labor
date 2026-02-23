#!/bin/bash

# 勞務報酬簽領系統 - 資料庫初始化檢查

echo "🔍 檢查資料庫配置..."
echo ""

cd "$(dirname "$0")/server"

# 使用 Node.js 檢查數據庫
node -e "
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data.sqlite');

console.log('📍 資料庫位置:', DB_PATH);

const db = new sqlite3.Database(DB_PATH);

db.all(\"SELECT name FROM sqlite_master WHERE type='table'\", (err, tables) => {
  if (err) {
    console.error('❌ 資料庫錯誤:', err);
    process.exit(1);
  }

  console.log('✅ 資料庫表格:');
  tables.forEach(t => {
    console.log('  • ' + t.name);
  });

  // 檢查提交記錄
  db.get('SELECT COUNT(*) as count FROM submissions', (err, row) => {
    console.log('');
    console.log('📊 當前狀態:');
    console.log('  • 已提交記錄:', row.count);

    db.get('SELECT SUM(totalAmount) as total FROM submissions', (err, row) => {
      console.log('  • 總金額:', row.total ? `NT$ ${row.total.toLocaleString()}` : 'NT$ 0');

      db.close();
      console.log('');
      console.log('✅ 資料庫檢查完成!');
    });
  });
});
"

echo ""
