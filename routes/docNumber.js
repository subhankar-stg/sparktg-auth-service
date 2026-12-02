const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/jwt");
const DocNumber = require("../models/DocNumber");

router.post("/doc-number", requireAuth, async (req, res) => {
  try {
    const type = (req.body.type || "pi").toLowerCase();
    if (!["pi", "po"].includes(type))
      return res.status(400).json({ error: "type must be pi or po" });

    const now      = new Date();
    const year     = now.getFullYear();
    const month    = now.getMonth() + 1;

    const doc = await DocNumber.findOneAndUpdate(
      { type, year, month },
      { $inc: { counter: 1 } },
      { upsert: true, new: true }
    );

    const pad      = String(doc.counter).padStart(3, "0");
    const monthPad = String(month).padStart(2, "0");
    const number   = `${type.toUpperCase()}-${year}${monthPad}-${pad}`;

    res.json({ number, type, date: now.toISOString().slice(0, 10), counter: doc.counter });
  } catch {
    res.status(500).json({ error: "Failed to generate number" });
  }
});

module.exports = router;
