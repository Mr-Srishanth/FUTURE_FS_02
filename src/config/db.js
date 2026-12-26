const mongoose = require('mongoose');

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/future_fs_02';
  await mongoose.connect(mongoUri);
  return mongoose.connection;
}

module.exports = connectDB;
