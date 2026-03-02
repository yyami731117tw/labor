const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const sentry = require('../_sentry');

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
  if (req.method !== 'GET') return res.status(405).end();
  const { id } = req.query || req.params || {};
  if (!id) return res.status(400).json({ ok: false, error: 'missing id' });
  const key = `submissions/${id}.json`;
  try {
    const get = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
    const text = await streamToString(get.Body);
    return res.status(200).json(JSON.parse(text));
  } catch (err) {
    console.error(err);
    try { sentry.captureException(err); } catch (e) {}
    return res.status(404).json({ ok: false, error: 'not found' });
  }
};
