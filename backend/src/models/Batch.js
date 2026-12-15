const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema(
  {
    stepName: { type: String, required: true },
    zoneId: { type: String, required: true },
    responsibleUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    responsibleName: { type: String, required: true },
    enteredAt: { type: Date, default: Date.now },
    exitedAt: { type: Date, default: null },
    status: { type: String, enum: ['EN_COURS', 'CONFORME', 'ANOMALIE', 'BLOQUE'], default: 'EN_COURS' },
    notes: { type: String, default: '' },
  },
  { _id: true }
);

const batchSchema = new mongoose.Schema(
  {
    batchCode: { type: String, required: true, unique: true, trim: true },
    productName: { type: String, required: true, trim: true },
    quantityKg: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['EN_COURS', 'CONFORME', 'ANOMALIE', 'BLOQUE'],
      default: 'EN_COURS',
    },
    currentZoneId: { type: String, required: true, trim: true },
    thresholds: {
      minTemp: { type: Number, default: 0 },
      maxTemp: { type: Number, default: 6 },
    },
    steps: { type: [stepSchema], default: [] },
    recallReason: { type: String, default: null },
    recalledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

batchSchema.index({ status: 1, currentZoneId: 1 });

module.exports = mongoose.model('Batch', batchSchema);
