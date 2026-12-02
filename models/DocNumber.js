const mongoose = require("mongoose");

const docNumberSchema = new mongoose.Schema({
  type:    { type: String, enum: ["pi", "po"], required: true },
  year:    { type: Number, required: true },
  month:   { type: Number, required: true },
  counter: { type: Number, default: 0 },
});

docNumberSchema.index({ type: 1, year: 1, month: 1 }, { unique: true });

module.exports = mongoose.model("DocNumber", docNumberSchema);
