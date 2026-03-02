const express = require('express');
const bodyParser = require('body-parser');

const health = require('../api/health');
const submit = require('../api/submit');
const submissions = require('../api/submissions');
const config = require('../api/config');

function createApp() {
  const app = express();
  app.use(bodyParser.json({ limit: '10mb' }));
  app.get('/api/health', health);
  app.post('/api/submit', submit);
  app.get('/api/submissions', submissions);
  app.get('/api/config', config);
  app.post('/api/config', config);
  return app;
}

module.exports = createApp();
