const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const fs = require('fs-extra');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/', express.static(path.join(__dirname, '..', 'client')));

// 上傳目錄設置
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const IMAGES_DIR = path.join(UPLOAD_DIR, 'images');
fs.ensureDirSync(UPLOAD_DIR);
fs.ensureDirSync(IMAGES_DIR);

// Multer 配置
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, IMAGES_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext);
  }
});
const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// 配置文件路徑
const CONFIG_PATH = path.join(__dirname, 'config.json');

function readConfig() {
  try {
    return fs.readJsonSync(CONFIG_PATH);
  } catch (e) {
    return {
      company_name: '',
      service_content: '教學服務',
      minimum_wage: 29500,
      show_amount: true,
      show_bank: true
    };
  }
}

function writeConfig(cfg) {
  fs.writeJsonSync(CONFIG_PATH, cfg, { spaces: 2 });
}

// 初始化 SQLite 數據庫
const DB_PATH = path.join(__dirname, 'data.sqlite');
const db = new sqlite3.Database(DB_PATH);

db.serialize(() => {
  // 主表：提交記錄
  db.run(`CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    idNumber TEXT NOT NULL,
    phone TEXT NOT NULL,
    permanentAddress TEXT NOT NULL,
    mailingAddress TEXT,
    bankName TEXT,
    branchName TEXT,
    accountNumber TEXT,
    accountHolder TEXT,
    totalAmount REAL DEFAULT 0,
    incomeType TEXT,
    taxDeduction REAL DEFAULT 0,
    healthInsurance REAL DEFAULT 0,
    netAmount REAL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    submittedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 圖片表
  db.run(`CREATE TABLE IF NOT EXISTS submission_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id INTEGER NOT NULL,
    image_type TEXT NOT NULL,
    file_path TEXT NOT NULL,
    base64_data LONGTEXT,
    file_size INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
  )`);

  // 創建索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_submissions_created ON submissions(created_at)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_images_submission ON submission_images(submission_id)`);
});

// ==================== API 端點 ====================

// 獲取配置
app.get('/api/config', (req, res) => {
  res.json(readConfig());
});

// 保存配置
app.post('/api/config', (req, res) => {
  try {
    const cfg = req.body;
    writeConfig(cfg);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save config' });
  }
});

// 提交表單（包含圖片）
app.post('/api/submit', async (req, res) => {
  try {
    const data = req.body;

    // 驗證必填字段
    if (!data.name || !data.idNumber || !data.phone || !data.permanentAddress) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let submissionId;

    // 插入主表
    await new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO submissions (
          name, idNumber, phone, permanentAddress, mailingAddress,
          bankName, branchName, accountNumber, accountHolder,
          totalAmount, incomeType, taxDeduction, healthInsurance, netAmount,
          status, submittedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        data.name,
        data.idNumber,
        data.phone,
        data.permanentAddress,
        data.mailingAddress || null,
        data.bankName || null,
        data.branchName || null,
        data.accountNumber || null,
        data.accountHolder || null,
        data.totalAmount || 0,
        data.incomeType || null,
        data.taxDeduction || 0,
        data.healthInsurance || 0,
        data.netAmount || 0,
        'pending',
        new Date().toISOString()
      );

      stmt.finalize((err) => {
        if (err) reject(err);
        else {
          db.get('SELECT last_insert_rowid() as id', (err, row) => {
            if (err) reject(err);
            else {
              submissionId = row.id;
              resolve();
            }
          });
        }
      });
    });

    // 保存圖片
    if (data.images) {
      const imageTypes = ['idFrontImage', 'idBackImage', 'passbookImage', 'signatureImage'];

      for (const imageType of imageTypes) {
        if (data.images[imageType]) {
          await saveImage(submissionId, imageType, data.images[imageType]);
        }
      }
    }

    res.json({
      ok: true,
      id: submissionId,
      message: 'Submission received successfully'
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to submit' });
  }
});

// 保存圖片到數據庫和文件系統
async function saveImage(submissionId, imageType, base64Data) {
  const sanitizedType = imageType.replace(/Image$/, '');

  if (base64Data.startsWith('data:')) {
    // 提取 base64 數據
    const matches = base64Data.match(/^data:(image\/[^;]+);base64,(.+)$/);
    if (!matches) {
      throw new Error('Invalid image format');
    }

    const mimeType = matches[1];
    const base64String = matches[2];
    const ext = mimeType === 'image/png' ? '.png' : '.jpg';

    const fileName = `${submissionId}-${sanitizedType}-${Date.now()}${ext}`;
    const filePath = path.join(IMAGES_DIR, fileName);

    // 保存到文件系統
    const buffer = Buffer.from(base64String, 'base64');
    await fs.writeFile(filePath, buffer);

    // 保存記錄到數據庫
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO submission_images (submission_id, image_type, file_path, base64_data, file_size)
         VALUES (?, ?, ?, ?, ?)`,
        [
          submissionId,
          imageType,
          `/uploads/images/${fileName}`,
          base64String,
          buffer.length
        ],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }
}

// 獲取所有提交記錄
app.get('/api/submissions', (req, res) => {
  db.all(
    `SELECT * FROM submissions ORDER BY created_at DESC`,
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
      }

      // 為每個提交記錄加載圖片
      const promises = (rows || []).map(row =>
        new Promise((resolve) => {
          db.all(
            `SELECT * FROM submission_images WHERE submission_id = ?`,
            [row.id],
            (err, images) => {
              row.images = images || [];
              resolve();
            }
          );
        })
      );

      Promise.all(promises).then(() => {
        res.json(rows);
      });
    }
  );
});

// 獲取單個提交記錄
app.get('/api/submissions/:id', (req, res) => {
  const id = parseInt(req.params.id);

  db.get(
    `SELECT * FROM submissions WHERE id = ?`,
    [id],
    (err, row) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
      }

      if (!row) {
        return res.status(404).json({ error: 'Not found' });
      }

      // 加載該提交的圖片
      db.all(
        `SELECT * FROM submission_images WHERE submission_id = ?`,
        [id],
        (err, images) => {
          row.images = images || [];
          res.json(row);
        }
      );
    }
  );
});

// 上傳圖片到現有提交記錄
app.post('/api/submissions/:id/upload-image', upload.single('image'), async (req, res) => {
  try {
    const submissionId = parseInt(req.params.id);
    const imageType = req.body.imageType || 'unknown';

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileName = req.file.filename;
    const filePath = `/uploads/images/${fileName}`;

    // 讀取文件為 base64
    const buffer = await fs.readFile(req.file.path);
    const base64String = buffer.toString('base64');

    // 插入數據庫記錄
    db.run(
      `INSERT INTO submission_images (submission_id, image_type, file_path, file_size)
       VALUES (?, ?, ?, ?)`,
      [submissionId, imageType, filePath, buffer.length],
      (err) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ error: 'Failed to save image' });
        }

        res.json({
          ok: true,
          url: filePath,
          size: buffer.length
        });
      }
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 獲取提交統計
app.get('/api/stats', (req, res) => {
  db.get(
    `SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
      COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
      SUM(totalAmount) as totalAmount
     FROM submissions`,
    (err, row) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(row);
    }
  );
});

// 更新提交狀態
app.patch('/api/submissions/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  db.run(
    `UPDATE submissions SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [status, id],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to update' });
      }

      res.json({ ok: true });
    }
  );
});

// 刪除提交記錄（級聯刪除圖片）
app.delete('/api/submissions/:id', (req, res) => {
  const id = parseInt(req.params.id);

  db.run(
    `DELETE FROM submissions WHERE id = ?`,
    [id],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to delete' });
      }

      res.json({ ok: true });
    }
  );
});

// 匯出 CSV 報告
app.get('/api/export/csv', (req, res) => {
  db.all(
    `SELECT * FROM submissions ORDER BY created_at DESC`,
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
      }

      if (!rows || rows.length === 0) {
        return res.json({ error: 'No data to export' });
      }

      // 生成 CSV
      const headers = [
        'ID', '姓名', '身分證號', '電話', '戶籍地址', '通訊地址',
        '銀行', '分行', '帳號', '戶名',
        '總金額', '所得類別', '扣稅', '健保', '淨額', '狀態', '提交時間'
      ];

      const rows_data = rows.map(r => [
        r.id,
        r.name,
        r.idNumber,
        r.phone,
        r.permanentAddress,
        r.mailingAddress || '',
        r.bankName || '',
        r.branchName || '',
        r.accountNumber || '',
        r.accountHolder || '',
        r.totalAmount,
        r.incomeType,
        r.taxDeduction,
        r.healthInsurance,
        r.netAmount,
        r.status,
        r.submittedAt
      ]);

      const csv = [
        headers.join(','),
        ...rows_data.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=submissions.csv');
      res.send('\uFEFF' + csv); // BOM for Excel
    }
  );
});

// 健康檢查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 主頁
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

// 錯誤處理
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// 啟動服務器
const os = require('os');

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

app.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log(`
╔════════════════════════════════════════════════════════╗
║        ✅ 勞務報酬簽領系統 - 服務器已啟動              ║
╚════════════════════════════════════════════════════════╝

🌐 訪問地址：
   本地訪問: http://localhost:${PORT}
   網絡訪問: http://${localIP}:${PORT}
   
📱 訪客用裝置請使用: http://${localIP}:${PORT}
   
📁 數據存儲：
   數據庫: ${DB_PATH}
   上傳目錄: ${UPLOAD_DIR}
   
💡 確保防火牆允許 ${PORT} 端口訪問
`);
});

// 優雅關閉
process.on('SIGINT', () => {
  db.close();
  process.exit(0);
});
