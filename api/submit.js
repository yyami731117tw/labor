const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { v4: uuidv4 } = require('uuid');
const sentry = require('./_sentry');

const s3 = new S3Client({ region: process.env.AWS_REGION });

function base64ToBuffer(base64) {
  const matches = base64.match(/^data:(.+);base64,(.+)$/);
  let data = base64;
  let contentType = 'application/octet-stream';
  if (matches) {
    contentType = matches[1];
    data = matches[2];
  }
  const buf = Buffer.from(data, 'base64');
  return { buf, contentType };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

    // Basic validation
    const form = body.form || body;
    if (!form || !form.name || !form.idNumber) {
      return res.status(400).json({ ok: false, error: 'missing required form fields' });
    }
    const id = uuidv4();

    let imageKey = null;
    if (body.imageBase64) {
      // size and type limits
      const matches = String(body.imageBase64).match(/^data:(.+);base64,(.+)$/);
      if (!matches) return res.status(400).json({ ok: false, error: 'invalid imageBase64 format' });
      const contentType = matches[1];
      const b64 = matches[2];
      const allowed = ['image/png', 'image/jpeg'];
      if (!allowed.includes(contentType)) return res.status(400).json({ ok: false, error: 'unsupported image type' });
      const byteLength = Buffer.from(b64, 'base64').length;
      const MAX_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024); // default 5MB
      if (byteLength > MAX_BYTES) return res.status(413).json({ ok: false, error: 'image too large' });

      const { buf } = base64ToBuffer(body.imageBase64);
      imageKey = `images/${id}`;
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: imageKey,
        Body: buf,
        ContentType: contentType,
      }));
    }

    const metadata = {
      id,
      createdAt: new Date().toISOString(),
      form: body.form || body,
      imageKey,
    };

    const metaKey = `submissions/${id}.json`;
    await s3.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: metaKey,
      Body: JSON.stringify(metadata),
      ContentType: 'application/json',
    }));

    res.status(200).json({ ok: true, id, metadata });
  } catch (err) {
    console.error(err);
    try { sentry.captureException(err); } catch (e) {}
    res.status(500).json({ ok: false, error: String(err) });
  }
};
