const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema(
  {
    timestamp: { type: Date, required: true },
    metadata: {
      deviceId: { type: String, required: true },
      zoneId: { type: String, required: true },
      batchCode: { type: String, default: null },
      source: { type: String, enum: ['real', 'simulated'], default: 'simulated' },
    },
    temperature: { type: Number, required: true },
    humidity: { type: Number, required: true },
  },
  {
    collection: 'telemetry',
    versionKey: false,
  }
);

module.exports = mongoose.model('Telemetry', telemetrySchema);
