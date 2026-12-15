const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  zoneId: { type: String, required: true },
  batchCode: { type: String, default: null },
  type: {
    type: String,
    enum: ['TEMP_HIGH', 'TEMP_LOW', 'HUMIDITY_HIGH', 'DEVICE_OFFLINE', 'BATCH_RECALL'],
    required: true,
  },
  message: { type: String, required: true },
  value: { type: Number, default: null },
  threshold: { type: Number, default: null },
  acknowledged: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

alertSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
