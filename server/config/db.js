// DB Config - Day 1 Skeleton
// Asli DB Connection Feature Branch me nahi, yahan base me hai.
const mongoose = require('mongoose');

async function connectDB() {
  try {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/school_crm';
    await mongoose.connect(uri);
    console.log('DB Connected');
  } catch (err) {
    console.log('DB Connection Fail:', err.message);
  }
}
module.exports = connectDB;
