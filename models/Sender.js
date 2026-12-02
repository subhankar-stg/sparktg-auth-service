const mongoose = require("mongoose");

const senderSchema = new mongoose.Schema({
  agentEmail:  { type: String, required: true, unique: true },
  appPassword: String,
  address:     String,
  configured:  { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model("Sender", senderSchema);
