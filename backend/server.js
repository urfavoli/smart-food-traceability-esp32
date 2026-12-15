require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const connectDB = require('./src/config/db');
const { connectMQTT } = require('./src/config/mqtt');
const { startTelemetryWorker } = require('./src/mqtt/telemetryWorker');

const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const deviceRoutes = require('./src/routes/deviceRoutes');
const batchRoutes = require('./src/routes/batchRoutes');
const telemetryRoutes = require('./src/routes/telemetryRoutes');
const alertRoutes = require('./src/routes/alertRoutes');
const auditRoutes = require('./src/routes/auditRoutes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'smart-food-traceability-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api', telemetryRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/audit', auditRoutes);

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  const mqttClient = connectMQTT();
  startTelemetryWorker(mqttClient);

  app.listen(PORT, () => {
    console.log(`[API] Server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('[API] Startup failed:', err);
  process.exit(1);
});
