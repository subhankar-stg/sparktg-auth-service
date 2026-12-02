const mongoose = require("mongoose");

// Cache the connection across serverless invocations (Vercel / cold-start friendly)
let cached = global.__mongoConn;

module.exports = async function connectDB() {
  if (cached) return cached;
  try {
    cached = global.__mongoConn = await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected");
    return cached;
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
};
