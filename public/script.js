// API 基礎設定
const API_BASE = '/api';

let config = {
  company_name: '',
  service_content: '教學服務',
  minimum_wage: 29500,
  show_amount: true,
  show_bank: true
};

let submissions = [];
let signaturePad = null;
let formData = {
  passbookImage: null,
  idFrontImage: null,
  idBackImage: null,
  signatureImage: null
};
let currentDetailRecord = null;

// 加載配置
async function loadConfig() {
  try {
    const res = await fetch(`${API_BASE}/config`);
    if (res.ok) {
      let data = {};
      try { data = await res.json(); } catch (e) { data = {}; }
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        config = { ...config, ...data };
        applyConfig();
        // if there was a local backup, remove it when server config loaded
        try { localStorage.removeItem('local_config_backup'); } catch (e) {}
      } else {
        // try local backup
        try {
          const backup = JSON.parse(localStorage.getItem('local_config_backup') || 'null');
          if (backup && typeof backup === 'object') {
            config = { ...config, ...backup };
            applyConfig();
            showToast('已載入本地設定', 'success');
            // try to sync local backup to server
            (async () => {
              try {
                const r = await fetch(`${API_BASE}/config`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(backup)
                });
                if (r.ok) {
                  localStorage.removeItem('local_config_backup');
                  showToast('本地設定已同步至伺服器', 'success');
                }
              } catch (e) {
                console.warn('sync backup failed', e);
              }
            })();
          }
        } catch (e) {
          console.warn('no local config backup', e);
        }
      }
    } else {
      console.warn('loadConfig: non-ok response', res.status);
      // fallback to local
      try {
        const backup = JSON.parse(localStorage.getItem('local_config_backup') || 'null');
        if (backup && typeof backup === 'object') {
          config = { ...config, ...backup };
          applyConfig();
          showToast('已載入本地設定', 'success');
        }
      } catch (e) { console.warn(e); }
    }
  } catch (err) {
    console.error('Failed to load config:', err);
    // fallback to local
    try {
      const backup = JSON.parse(localStorage.getItem('local_config_backup') || 'null');
      if (backup && typeof backup === 'object') {
        config = { ...config, ...backup };
        applyConfig();
        showToast('已載入本地設定', 'success');
      }
    } catch (e) { console.warn(e); }
  }
}

// 保存配置
async function saveConfig() {
  try {
    const res = await fetch(`${API_BASE}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error('Failed to save config:', res.status, text);
      // save to local backup
      try { localStorage.setItem('local_config_backup', JSON.stringify(config)); } catch (e) {}
      showToast('設定儲存失敗，已儲存至本機備份', 'error');
    }
  } catch (err) {
    console.error('Failed to save config:', err);
    try { localStorage.setItem('local_config_backup', JSON.stringify(config)); } catch (e) {}
    showToast('設定儲存失敗，已儲存至本機備份', 'error');
  }
}

// 應用配置
function applyConfig() {
  document.getElementById('form-company-name').textContent = config.company_name || '';
  document.getElementById('form-company-name').style.display = config.company_name ? 'block' : 'none';
  document.getElementById('confirm-company').textContent = config.company_name || '本公司';
  document.getElementById('service-display').textContent = config.service_content || '教學服務';
  
  document.getElementById('admin-company').value = config.company_name || '';
  document.getElementById('admin-service').value = config.service_content || '';
  document.getElementById('admin-wage').value = config.minimum_wage || 29500;
  document.getElementById('admin-show-amount').checked = config.show_amount !== false;
  document.getElementById('admin-show-bank').checked = config.show_bank !== false;

  document.getElementById('amount-section').style.display = config.show_amount !== false ? 'block' : 'none';
  document.getElementById('bank-section').style.display = config.show_bank !== false ? 'block' : 'none';
  document.getElementById('deduction-info').style.display = config.show_amount !== false ? 'block' : 'none';
}

// 視圖切換
function showView(view) {
  if (view === 'admin') {
    // 檢查是否已認證
    if (!sessionStorage.getItem('adminAuthenticated')) {
      // 顯示密碼驗證對話框
      document.getElementById('password-modal').classList.remove('hidden');
      document.getElementById('password-input').value = '';
      document.getElementById('password-input').focus();
      document.getElementById('password-error').classList.add('hidden');
      return;
    }
  }
  
  document.getElementById('form-view').classList.toggle('hidden', view !== 'form');
  document.getElementById('admin-view').classList.toggle('hidden', view !== 'admin');
  document.getElementById('btn-form').classList.toggle('bg-white/40', view === 'form');
  document.getElementById('btn-admin').classList.toggle('bg-white/40', view === 'admin');
}

// 驗證密碼
function verifyPassword() {
  const password = document.getElementById('password-input').value;
  const correctPassword = '850505'; // 預設密碼
  
  if (password === correctPassword) {
    // 密碼正確，保存認證狀態
    sessionStorage.setItem('adminAuthenticated', 'true');
    document.getElementById('password-modal').classList.add('hidden');
    // 進入後台管理
    document.getElementById('form-view').classList.add('hidden');
    document.getElementById('admin-view').classList.remove('hidden');
    document.getElementById('btn-form').classList.remove('bg-white/40');
    document.getElementById('btn-admin').classList.add('bg-white/40');
    loadSubmissions();
    showToast('✓ 認證成功', 'success');
  } else {
    // 密碼錯誤
    const errorEl = document.getElementById('password-error');
    errorEl.textContent = '密碼錯誤，請重試';
    errorEl.classList.remove('hidden');
    document.getElementById('password-input').select();
  }
}

// 關閉密碼驗證對話框
function closePasswordModal() {
  document.getElementById('password-modal').classList.add('hidden');
  document.getElementById('password-input').value = '';
  document.getElementById('password-error').classList.add('hidden');
}

// 初始化簽名板
function initSignaturePad() {
  const canvas = document.getElementById('signature-pad');
  const ctx = canvas.getContext('2d');
  
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = 200;
  
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function startDrawing(e) {
    isDrawing = true;
    const pos = getPos(e);
    lastX = pos.x;
    lastY = pos.y;
    e.preventDefault();
  }

  function draw(e) {
    if (!isDrawing) return;
    e.preventDefault();
    
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    
    lastX = pos.x;
    lastY = pos.y;
  }

  function stopDrawing() {
    isDrawing = false;
  }

  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);
  
  canvas.addEventListener('touchstart', startDrawing);
  canvas.addEventListener('touchmove', draw);
  canvas.addEventListener('touchend', stopDrawing);

  signaturePad = {
    canvas,
    ctx,
    isEmpty: () => {
      try {
        if (signaturePad && signaturePad.emptyDataURL) {
          return signaturePad.toDataURL() === signaturePad.emptyDataURL;
        }
      } catch (e) { /* fallback below */ }
      const pixelData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      return !pixelData.some((channel, i) => i % 4 === 3 && channel !== 0);
    },
    clear: () => ctx.clearRect(0, 0, canvas.width, canvas.height),
    toDataURL: () => canvas.toDataURL()
  };
  // record empty canvas snapshot for reliable empty-checking
  try {
    signaturePad.emptyDataURL = signaturePad.toDataURL();
  } catch (e) { /* ignore */ }
}

function clearSignature() {
  if (signaturePad) signaturePad.clear();
}

// 相同地址複選
document.getElementById('same-addr').addEventListener('change', function() {
  if (this.checked) {
    document.getElementById('inp-mailing-addr').value = document.getElementById('inp-permanent-addr').value;
  }
});

// 計算扣款
function calculateDeductions() {
  const amount = parseFloat(document.getElementById('inp-amount').value) || 0;
  const minWage = config.minimum_wage || 29500;
  
  let tax = 0;
  let health = 0;
  let note = '';

  if (amount >= minWage) {
    tax = Math.round(amount * 0.1);
    health = Math.round(amount * 0.0211);
    note = `金額達基本工資門檻 (NT$ ${minWage.toLocaleString()})，需代扣所得稅及二代健保`;
  } else if (amount > 0) {
    note = `金額未達基本工資門檻 (NT$ ${minWage.toLocaleString()})，無需代扣`;
  }

  const net = amount - tax - health;

  document.getElementById('tax-amount').textContent = `NT$ ${tax.toLocaleString()}`;
  document.getElementById('health-amount').textContent = `NT$ ${health.toLocaleString()}`;
  document.getElementById('net-amount').textContent = `NT$ ${net.toLocaleString()}`;
  document.getElementById('deduction-note').textContent = note;

  return { tax, health, net };
}

// 圖片壓縮
function compressImage(file, maxWidth = 600, quality = 0.5) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// 身分證上傳用浮水印
async function handleIdUpload(event, side) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    let compressedUrl = await compressImage(file, 600, 0.5);
    
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.font = `bold ${Math.max(img.width / 12, 24)}px "Noto Sans TC", sans-serif`;
      ctx.fillStyle = '#ff0000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      const text = '僅供勞務報酬申報使用';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2);
      
      ctx.restore();
      
      const finalUrl = canvas.toDataURL('image/jpeg', 0.5);
      formData[side === 'front' ? 'idFrontImage' : 'idBackImage'] = finalUrl;
      
      const previewEl = document.getElementById(`id-${side}-preview`);
      previewEl.innerHTML = `<img src="${finalUrl}" class="max-h-32 mx-auto rounded">`;
    };
    img.src = compressedUrl;
  } catch (err) {
    console.error('Image compression failed:', err);
    showToast('圖片處理失敗', 'error');
  }
}

async function handlePassbookUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const compressedUrl = await compressImage(file, 600, 0.5);
    formData.passbookImage = compressedUrl;
    document.getElementById('passbook-preview').innerHTML = `<img src="${compressedUrl}" class="max-h-32 mx-auto rounded">`;
  } catch (err) {
    console.error('Image compression failed:', err);
    showToast('圖片處理失敗', 'error');
  }
}

// 表單驗證
function validateForm() {
  const required = ['inp-name', 'inp-id', 'inp-phone', 'inp-permanent-addr'];
  
  if (config.show_amount !== false) {
    required.push('inp-amount');
  }
  
  if (config.show_bank !== false) {
    required.push('inp-bank', 'inp-branch', 'inp-account', 'inp-holder');
  }

  for (const id of required) {
    const el = document.getElementById(id);
    if (!el.value.trim()) {
      showToast('請填寫所有必填欄位', 'error');
      el.focus();
      return false;
    }
  }

  const idNum = document.getElementById('inp-id').value;
  // normalize to uppercase for validation
  const normalizedId = idNum.toUpperCase();
  document.getElementById('inp-id').value = normalizedId;
  if (!/^[A-Z][12][0-9]{8}$/.test(normalizedId)) {
    showToast('身分證字號格式不正確', 'error');
    return false;
  }

  if (signaturePad && signaturePad.isEmpty()) {
    showToast('請簽名確認', 'error');
    return false;
  }

  if (!formData.idFrontImage || !formData.idBackImage) {
    showToast('請上傳身分證正反面', 'error');
    return false;
  }

  return true;
}

// 收集表單數據
function collectFormData() {
  const deductions = calculateDeductions();
  
  formData.signatureImage = signaturePad ? signaturePad.toDataURL() : '';
  
  return {
    name: document.getElementById('inp-name').value,
    idNumber: document.getElementById('inp-id').value,
    phone: document.getElementById('inp-phone').value,
    permanentAddress: document.getElementById('inp-permanent-addr').value,
    mailingAddress: document.getElementById('inp-mailing-addr').value || document.getElementById('inp-permanent-addr').value,
    bankName: document.getElementById('inp-bank').value || '',
    branchName: document.getElementById('inp-branch').value || '',
    accountNumber: document.getElementById('inp-account').value || '',
    accountHolder: document.getElementById('inp-holder').value || '',
    totalAmount: parseFloat(document.getElementById('inp-amount').value) || 0,
    incomeType: document.getElementById('inp-income-type').value,
    taxDeduction: deductions.tax,
    healthInsurance: deductions.health,
    netAmount: deductions.net,
    submittedAt: new Date().toISOString(),
    status: 'pending',
    images: formData
  };
}

// 生成 A4 預覽 HTML
function generateA4HTML(data) {
  const companyName = config.company_name || '本公司';
  const serviceContent = config.service_content || '教學服務';
  const incomeTypeLabels = {
    '50': '50 薪資所得',
    '9A': '9A 執行業務所得',
    '9B': '9B 稿費',
    '92': '92 其他所得'
  };

  // 確保 images 對象存在
  const images = data.images || {
    idFrontImage: null,
    idBackImage: null,
    passbookImage: null,
    signatureImage: null
  };

  return `
        <div class="a4-page mx-auto" style="font-family: 'Noto Sans TC', sans-serif; font-size: 12px; line-height: 1.6;">
          <div style="text-align: center; margin-bottom: 20px;">
            ${config.company_name ? `<h1 style="font-size: 20px; font-weight: bold; margin-bottom: 8px;">${config.company_name}</h1>` : ''}
            <h2 style="font-size: 18px; font-weight: bold; border-bottom: 2px solid #000; padding-bottom: 8px;">勞務報酬領款收據</h2>
          </div>
          
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td style="border: 1px solid #333; padding: 8px; width: 20%; background: #f5f5f5; font-weight: bold;">姓名</td>
              <td style="border: 1px solid #333; padding: 8px; width: 30%;">${data.name}</td>
              <td style="border: 1px solid #333; padding: 8px; width: 20%; background: #f5f5f5; font-weight: bold;">身分證字號</td>
              <td style="border: 1px solid #333; padding: 8px; width: 30%;">${data.idNumber}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">電話</td>
              <td style="border: 1px solid #333; padding: 8px;" colspan="3">${data.phone}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">戶籍地址</td>
              <td style="border: 1px solid #333; padding: 8px;" colspan="3">${data.permanentAddress}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">通訊地址</td>
              <td style="border: 1px solid #333; padding: 8px;" colspan="3">${data.mailingAddress}</td>
            </tr>
          </table>

          ${config.show_bank !== false ? `
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td colspan="4" style="border: 1px solid #333; padding: 8px; background: #e5e5e5; font-weight: bold;">銀行帳戶資料</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; width: 20%; background: #f5f5f5; font-weight: bold;">銀行名稱</td>
              <td style="border: 1px solid #333; padding: 8px; width: 30%;">${data.bankName}</td>
              <td style="border: 1px solid #333; padding: 8px; width: 20%; background: #f5f5f5; font-weight: bold;">分行名稱</td>
              <td style="border: 1px solid #333; padding: 8px; width: 30%;">${data.branchName}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">帳號</td>
              <td style="border: 1px solid #333; padding: 8px;">${data.accountNumber}</td>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">戶名</td>
              <td style="border: 1px solid #333; padding: 8px;">${data.accountHolder}</td>
            </tr>
          </table>
          ` : ''}

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td colspan="4" style="border: 1px solid #333; padding: 8px; background: #e5e5e5; font-weight: bold;">勞務內容與支領款項</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; width: 20%; background: #f5f5f5; font-weight: bold;">勞務內容</td>
              <td style="border: 1px solid #333; padding: 8px;" colspan="3">${serviceContent}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">所得類別</td>
              <td style="border: 1px solid #333; padding: 8px;" colspan="3">${incomeTypeLabels[data.incomeType] || data.incomeType}</td>
            </tr>
            ${config.show_amount !== false ? `
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">總金額</td>
              <td style="border: 1px solid #333; padding: 8px;">NT$ ${(data.totalAmount || 0).toLocaleString()}</td>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">代扣所得稅 10%</td>
              <td style="border: 1px solid #333; padding: 8px;">NT$ ${(data.taxDeduction || 0).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">代扣二代健保 2.11%</td>
              <td style="border: 1px solid #333; padding: 8px;">NT$ ${(data.healthInsurance || 0).toLocaleString()}</td>
              <td style="border: 1px solid #333; padding: 8px; background: #f5f5f5; font-weight: bold;">支領淨額</td>
              <td style="border: 1px solid #333; padding: 8px; font-weight: bold; color: #1e40af;">NT$ ${(data.netAmount || 0).toLocaleString()}</td>
            </tr>
            ` : ''}
          </table>

          <div style="display: flex; gap: 16px; margin-bottom: 16px;">
            <div style="flex: 1; border: 1px solid #333; padding: 8px;">
              <p style="font-weight: bold; margin-bottom: 8px; background: #f5f5f5; padding: 4px;">身分證正面</p>
              ${images.idFrontImage ? `<img src="${images.idFrontImage}" style="max-width: 100%; max-height: 150px; border: 1px solid #ddd;">` : '<p style="color: #999; padding: 40px 10px; text-align: center;">未上傳</p>'}
            </div>
            <div style="flex: 1; border: 1px solid #333; padding: 8px;">
              <p style="font-weight: bold; margin-bottom: 8px; background: #f5f5f5; padding: 4px;">身分證反面</p>
              ${images.idBackImage ? `<img src="${images.idBackImage}" style="max-width: 100%; max-height: 150px; border: 1px solid #ddd;">` : '<p style="color: #999; padding: 40px 10px; text-align: center;">未上傳</p>'}
            </div>
          </div>

          ${config.show_bank !== false && images.passbookImage ? `
          <div style="border: 1px solid #333; padding: 8px; margin-bottom: 16px;">
            <p style="font-weight: bold; margin-bottom: 8px; background: #f5f5f5; padding: 4px;">存摺封面</p>
            <img src="${images.passbookImage}" style="max-width: 200px; max-height: 150px; border: 1px solid #ddd;">
          </div>
          ` : ''}

          <div style="border: 2px solid #333; padding: 16px; margin-bottom: 16px; background: #fffbeb;">
            <p>茲收到 <strong>${companyName}</strong> 所給付之勞務報酬，上述資料經本人確認無誤。</p>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: end; margin-top: 24px;">
            <div>
              <p style="margin-bottom: 4px;">填表日期：${new Date(data.submittedAt || Date.now()).toLocaleDateString('zh-TW')}</p>
            </div>
            <div style="text-align: center;">
              <p style="font-weight: bold; margin-bottom: 8px;">領款人簽名</p>
              <div style="border-bottom: 2px solid #333; min-width: 200px; min-height: 80px; display: flex; align-items: end; justify-content: center; background: white;">
                ${images.signatureImage ? `<img src="${images.signatureImage}" style="max-height: 70px; border: 1px solid #ddd;">` : '<span style="color: #ccc;">未簽名</span>'}
              </div>
            </div>
          </div>
        </div>
      `;
}

// 預覽表單
function previewForm() {
  if (!validateForm()) return;
  
  const data = collectFormData();
  document.getElementById('preview-content').innerHTML = generateA4HTML(data);
  document.getElementById('preview-modal').classList.remove('hidden');
}

function closePreview() {
  document.getElementById('preview-modal').classList.add('hidden');
}

// 匯出 PDF
function exportPDF() {
  const content = document.getElementById('preview-content');
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>勞務報酬領款收據</title>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&display=swap" rel="stylesheet">
          <style>
            * { font-family: 'Noto Sans TC', sans-serif; }
            @page { size: A4; margin: 0; }
            body { margin: 0; }
            .a4-page { width: 210mm; min-height: 297mm; padding: 15mm; }
          </style>
        </head>
        <body>${content.innerHTML}</body>
        </html>
      `);
  printWindow.document.close();
  setTimeout(() => {
    printWindow.print();
  }, 500);
}

// 提交表單
document.getElementById('receipt-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  
  if (!validateForm()) return;

  const data = collectFormData();
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = '提交中...';
  submitBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (res.ok) {
      const result = await res.json();
      showToast('表單提交成功！');
      resetForm();
      loadSubmissions();
    } else {
      let errMsg = '提交失敗';
      try {
        const error = await res.json();
        errMsg = error.error || JSON.stringify(error) || errMsg;
      } catch (e) {
        const txt = await res.text().catch(() => '');
        errMsg = txt || errMsg;
      }
      showToast('提交失敗：' + errMsg, 'error');
    }
  } catch (err) {
    console.error('Submit error:', err);
    showToast('提交失敗：' + err.message, 'error');
  } finally {
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
});

// 重置表單
function resetForm() {
  document.getElementById('receipt-form').reset();
  clearSignature();
  formData = { passbookImage: null, idFrontImage: null, idBackImage: null, signatureImage: null };
  document.getElementById('passbook-preview').innerHTML = `
        <svg class="w-12 h-12 mx-auto mb-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
        <p>點擊上傳存摺封面圖片</p>
      `;
  document.getElementById('id-front-preview').innerHTML = `
        <svg class="w-12 h-12 mx-auto mb-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0"></path></svg>
        <p>點擊上傳正面</p>
      `;
  document.getElementById('id-back-preview').innerHTML = `
        <svg class="w-12 h-12 mx-auto mb-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0"></path></svg>
        <p>點擊上傳反面</p>
      `;
  calculateDeductions();
}

// 後台：保存設定
function saveSettings() {
  config.company_name = document.getElementById('admin-company').value;
  config.service_content = document.getElementById('admin-service').value;
  config.minimum_wage = parseInt(document.getElementById('admin-wage').value) || 29500;
  config.show_amount = document.getElementById('admin-show-amount').checked;
  config.show_bank = document.getElementById('admin-show-bank').checked;

  saveConfig();
  applyConfig();
  showToast('設定已儲存');
}

// 加載提交清單
async function loadSubmissions() {
  try {
    const res = await fetch(`${API_BASE}/submissions`);
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (Array.isArray(data)) submissions = data;
      else if (data && Array.isArray(data.submissions)) submissions = data.submissions;
      else submissions = [];
      renderSubmissions();
    } else {
      console.warn('loadSubmissions non-ok', res.status);
      submissions = [];
      renderSubmissions();
    }
  } catch (err) {
    console.error('Failed to load submissions:', err);
  }
}

// 渲染提交清單
function renderSubmissions() {
  const container = document.getElementById('submissions-list');
  const countEl = document.getElementById('submission-count');
  
  countEl.textContent = `共 ${submissions.length} 筆`;
  container.innerHTML = '';
  if (submissions.length === 0) {
    container.innerHTML = '<p class="text-slate-500 text-center py-8">尚無提交資料</p>';
    return;
  }

  submissions.forEach(sub => {
    const card = document.createElement('div');
    card.className = 'border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition cursor-pointer';
    card.addEventListener('click', () => viewDetail(sub.id));

    card.innerHTML = `
      <div class="flex justify-between items-start">
        <div>
          <p class="font-medium text-slate-800">${sub.name}</p>
          <p class="text-sm text-slate-500">${sub.idNumber}</p>
        </div>
        <div class="text-right">
          <p class="text-sm text-slate-500">${new Date(sub.submittedAt).toLocaleDateString('zh-TW')}</p>
          ${sub.totalAmount ? `<p class="font-medium text-blue-600">NT$ ${sub.totalAmount.toLocaleString()}</p>` : ''}
        </div>
      </div>
    `;

    container.appendChild(card);
  });
}

// 轉換資料庫圖片格式為前端期望的格式
function convertImagesToFormat(record) {
  const converted = { ...record };
  
  // 初始化 images 對象
  converted.images = {
    idFrontImage: null,
    idBackImage: null,
    passbookImage: null,
    signatureImage: null
  };

  // 如果有 images 陣列，轉換為對象格式
  if (Array.isArray(record.images) && record.images.length > 0) {
    record.images.forEach(img => {
      let imageData = null;

      // 優先使用 base64_data (完整 Base64)
      if (img.base64_data) {
        // 根據 image_type 推斷 MIME 類型
        let mimeType = 'image/jpeg';
        if (img.image_type === 'signatureImage') {
          mimeType = 'image/png';
        }
        imageData = `data:${mimeType};base64,${img.base64_data}`;
      }
      // 其次使用 file_path (本地文件路徑)
      else if (img.file_path) {
        imageData = img.file_path;
      }

      // 根據 image_type 將圖片分配到對應的屬性
      if (img.image_type === 'idFrontImage') {
        converted.images.idFrontImage = imageData;
      } else if (img.image_type === 'idBackImage') {
        converted.images.idBackImage = imageData;
      } else if (img.image_type === 'passbookImage') {
        converted.images.passbookImage = imageData;
      } else if (img.image_type === 'signatureImage') {
        converted.images.signatureImage = imageData;
      }
    });
  }

  return converted;
}

// 查看詳情
function viewDetail(id) {
  const record = submissions.find(s => s.id === id);
  if (!record) return;
  
  // 轉換圖片格式
  const convertedRecord = convertImagesToFormat(record);
  currentDetailRecord = convertedRecord;
  document.getElementById('detail-content').innerHTML = generateA4HTML(convertedRecord);
  document.getElementById('detail-modal').classList.remove('hidden');
}

function closeDetail() {
  document.getElementById('detail-modal').classList.add('hidden');
  currentDetailRecord = null;
}

function exportDetailPDF() {
  if (!currentDetailRecord) return;
  
  const html = generateA4HTML(currentDetailRecord);
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>勞務報酬領款收據 - ${currentDetailRecord.name}</title>
          <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700&display=swap" rel="stylesheet">
          <style>
            * { font-family: 'Noto Sans TC', sans-serif; }
            @page { size: A4; margin: 0; }
            body { margin: 0; }
            .a4-page { width: 210mm; min-height: 297mm; padding: 15mm; }
          </style>
        </head>
        <body>${html}</body>
        </html>
      `);
  printWindow.document.close();
  setTimeout(() => {
    printWindow.print();
  }, 500);
}

// 吐司提示
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-message');
  
  toast.className = `fixed bottom-4 right-4 px-6 py-3 rounded-lg shadow-lg transform transition-all duration-300 z-50 ${type === 'error' ? 'bg-red-600' : 'bg-green-600'} text-white`;
  toastMsg.textContent = message;
  
  toast.classList.remove('translate-y-20', 'opacity-0');
  
  setTimeout(() => {
    toast.classList.add('translate-y-20', 'opacity-0');
  }, 3000);
}

// 初始化
document.addEventListener('DOMContentLoaded', async function() {
  initSignaturePad();
  await loadConfig();
  await loadSubmissions();
  showView('form');
});

// 窗口調整大小時重新初始化簽名板
window.addEventListener('resize', function() {
  if (signaturePad) {
    const canvas = document.getElementById('signature-pad');
    const imageData = canvas.toDataURL();
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    
    if (!signaturePad.isEmpty()) {
      const img = new Image();
      img.onload = function() {
        signaturePad.ctx.drawImage(img, 0, 0);
      };
      img.src = imageData;
    }
  }
});
