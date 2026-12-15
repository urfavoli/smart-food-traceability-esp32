const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_food_traceability';
  await mongoose.connect(uri);
  console.log('[DB] Connected to MongoDB');
}

module.exports = connectDB;
