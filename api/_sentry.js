let sentry = {
  captureException: (e) => {},
  captureMessage: (m) => {}
};

try {
  if (process.env.SENTRY_DSN) {
    // lazy require to avoid forcing dependency if not used
    // eslint-disable-next-line global-require
    const Sentry = require('@sentry/node');
    Sentry.init({ dsn: process.env.SENTRY_DSN });
    sentry = Sentry;
  }
} catch (e) {
  // no-op if sentry not installed
  console.warn('Sentry init failed or not installed:', e && e.message);
}

module.exports = sentry;
