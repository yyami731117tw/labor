/**
 * Cloudflare Workers - 勞務報酬簽領系統 API
 * 部署到 Cloudflare Workers
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

// helper: base64 -> Uint8Array (Cloudflare Workers 環境)
function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// 配置存儲（使用 Cloudflare KV）
let config = {
  company_name: '',
  service_content: '教學服務',
  minimum_wage: 29500,
  show_amount: true,
  show_bank: true
};

// 模擬提交數據存儲（使用 KV 或 D1）
const submissions = new Map();

// 健康檢查
export async function handleHealth(request, env) {
  return new Response(
    JSON.stringify({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      environment: 'Cloudflare Workers'
    }),
    { headers: CORS_HEADERS }
  );
}

// 獲取配置
export async function handleGetConfig(request, env) {
  return new Response(JSON.stringify(config), { headers: CORS_HEADERS });
}

// 保存配置
export async function handlePostConfig(request, env) {
  try {
    const data = await request.json();
    config = { ...config, ...data };
    
    // 保存到 KV
    if (env.CONFIG_KV) {
      await env.CONFIG_KV.put('config', JSON.stringify(config));
    }
    
    return new Response(JSON.stringify({ success: true }), { headers: CORS_HEADERS });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

// 提交表單
export async function handleSubmit(request, env) {
  try {
    const formData = await request.json();
    const id = Date.now().toString();
    
    // 保存提交數據到 KV 或 D1
    if (env.SUBMISSIONS_KV) {
      await env.SUBMISSIONS_KV.put(id, JSON.stringify(formData));
    }
    
    // 保存圖片到 Cloudflare R2（如果有配置）
    if (formData.images) {
      for (const [key, imageData] of Object.entries(formData.images)) {
        if (imageData && imageData.startsWith('data:')) {
          // 提取 Base64 數據
          const base64Data = imageData.split(',')[1];
          // 將 base64 轉為 Uint8Array，供 R2 使用
          const bytes = base64ToUint8Array(base64Data);

          if (env.IMAGES_BUCKET) {
            await env.IMAGES_BUCKET.put(`${id}/${key}.png`, bytes, {
              httpMetadata: { contentType: 'image/png' }
            });
          }
        }
      }
    }
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        id,
        message: '表單提交成功'
      }),
      { headers: CORS_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: '提交失敗：' + err.message }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

// 獲取所有提交
export async function handleGetSubmissions(request, env) {
  try {
    const submissions = [];
    
    if (env.SUBMISSIONS_KV) {
      const keys = await env.SUBMISSIONS_KV.list();
      for (const key of keys.keys) {
        const data = await env.SUBMISSIONS_KV.get(key.name, 'json');
        if (data) {
          submissions.push({ id: key.name, ...data });
        }
      }
    }
    
    return new Response(
      JSON.stringify(submissions),
      { headers: CORS_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

// 獲取單個提交
export async function handleGetSubmission(request, env, id) {
  try {
    if (env.SUBMISSIONS_KV) {
      const data = await env.SUBMISSIONS_KV.get(id, 'json');
      if (data) {
        return new Response(
          JSON.stringify(data),
          { headers: CORS_HEADERS }
        );
      }
    }
    
    return new Response(
      JSON.stringify({ error: '找不到數據' }),
      { status: 404, headers: CORS_HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

// 主請求處理器
export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }
    
    const url = new URL(request.url);
    const pathname = url.pathname;
    
    // 路由配置
    if (pathname === '/health') {
      return handleHealth(request, env);
    }
    
    if (pathname === '/api/config' && request.method === 'GET') {
      return handleGetConfig(request, env);
    }
    
    if (pathname === '/api/config' && request.method === 'POST') {
      return handlePostConfig(request, env);
    }
    
    if (pathname === '/api/submit' && request.method === 'POST') {
      return handleSubmit(request, env);
    }
    
    if (pathname === '/api/submissions' && request.method === 'GET') {
      return handleGetSubmissions(request, env);
    }
    
    if (pathname.match(/^\/api\/submissions\/[^/]+$/)) {
      const id = pathname.split('/').pop();
      return handleGetSubmission(request, env, id);
    }
    
    return new Response(
      JSON.stringify({ error: '404 Not Found' }),
      { status: 404, headers: CORS_HEADERS }
    );
  }
};
