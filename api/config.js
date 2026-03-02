const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const sentry = require('./_sentry');

const s3 = new S3Client({ region: process.env.AWS_REGION });

async function streamToString(stream) {
  return await new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

module.exports = async (req, res) => {
  const key = 'config.json';
  try {
    if (req.method === 'GET') {
      try {
        const get = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
        const text = await streamToString(get.Body);
        return res.status(200).json(JSON.parse(text));
      } catch (e) {
        // not found -> return empty
        return res.status(200).json({});
      }
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: JSON.stringify(body),
        ContentType: 'application/json',
      }));
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET,POST');
    return res.status(405).end();
  } catch (err) {
    console.error(err);
    try { sentry.captureException(err); } catch (e) {}
    return res.status(500).json({ ok: false, error: String(err) });
  }
};
