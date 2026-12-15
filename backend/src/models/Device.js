const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    zoneId: { type: String, required: true, trim: true },
    status: { type: String, enum: ['online', 'offline'], default: 'offline' },
    lastSeen: { type: Date, default: null },
    lastSource: { type: String, enum: ['real', 'simulated'], default: 'simulated' },
    thresholds: {
      minTemp: { type: Number, default: 0 },
      maxTemp: { type: Number, default: 6 },
      maxHumidity: { type: Number, default: 80 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Device', deviceSchema);
