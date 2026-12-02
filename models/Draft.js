const mongoose = require("mongoose");
const crypto   = require("crypto");

const draftSchema = new mongoose.Schema({
  draftId:     { type: String, default: () => crypto.randomUUID() },
  agentEmail:  { type: String, required: true, index: true },
  title:       { type: String, default: "Untitled" },
  emailMode:   { type: String, default: "credentials" },
  formState:   { type: mongoose.Schema.Types.Mixed, default: {} },
  clientName:  String,
  clientEmail: String,
}, { timestamps: true });

module.exports = mongoose.model("Draft", draftSchema);
