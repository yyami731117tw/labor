const request = require('supertest');

// Mock S3 client to avoid real AWS calls
jest.mock('@aws-sdk/client-s3', () => {
  const mockSend = jest.fn().mockResolvedValue({});
  return {
    S3Client: function() { this.send = mockSend; },
    PutObjectCommand: class {},
    ListObjectsV2Command: class {},
    GetObjectCommand: class {}
  };
});

const app = require('./setupServer');

describe('API basic tests', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
  });

  test('POST /api/submit accepts small image and returns id', async () => {
    const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=';
    const body = { form: { name: 'Test', idNumber: 'A123456789' }, imageBase64: tinyPng };
    const res = await request(app).post('/api/submit').send(body).set('Content-Type', 'application/json');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('ok', true);
    expect(res.body).toHaveProperty('id');
  });

  test('POST /api/submit rejects oversized image', async () => {
    const largeB64 = 'data:image/png;base64,' + 'A'.repeat(6 * 1024 * 1024);
    const body = { form: { name: 'Test', idNumber: 'A123456789' }, imageBase64: largeB64 };
    const res = await request(app).post('/api/submit').send(body).set('Content-Type', 'application/json');
    expect([400,413]).toContain(res.status);
  });
});
