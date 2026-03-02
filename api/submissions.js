const { S3Client, ListObjectsV2Command, GetObjectCommand } = require('@aws-sdk/client-s3');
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
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const list = await s3.send(new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET,
      Prefix: 'submissions/',
    }));

    const items = list.Contents || [];
    const results = [];
    for (const obj of items) {
      try {
        const get = await s3.send(new GetObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: obj.Key,
        }));
        const bodyText = await streamToString(get.Body);
        results.push(JSON.parse(bodyText));
      } catch (e) {
        console.error('read error', obj.Key, e);
      }
    }

    res.status(200).json({ ok: true, count: results.length, submissions: results });
  } catch (err) {
    console.error(err);
    try { sentry.captureException(err); } catch (e) {}
    res.status(500).json({ ok: false, error: String(err) });
  }
};
