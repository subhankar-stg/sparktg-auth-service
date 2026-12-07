const mongoose = require("mongoose");

const logSchema = new mongoose.Schema({
  agentEmail:      { type: String, index: true },
  agentName:       String,
  toEmail:         String,
  toName:          String,
  ccEmail:         String,
  subject:         String,
  emailMode:       String,
  templateName:    String,
  productKeys:     String,
  fromGmail:       String,
  status:          { type: String, enum: ["sent", "failed"], default: "sent" },
  errorMessage:    String,
  attachmentCount: { type: Number, default: 0 },
  hasPdfDoc:       { type: Boolean, default: false },
  docNumber:       { type: String, index: true },   // PI-YYYYMM-NNN or PO-YYYYMM-NNN
  sentAt:          { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model("EmailLog", logSchema);
