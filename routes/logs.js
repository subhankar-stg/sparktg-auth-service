const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/jwt");
const EmailLog = require("../models/EmailLog");

router.get("/logs", requireAuth, async (req, res) => {
  try {
    const { page = "1", limit = "25", status, mode, search, agentId, from, to } = req.query;
    const p = Math.max(1, parseInt(page, 10));
    const l = Math.max(1, Math.min(100, parseInt(limit, 10)));

    const filter = {};
    if (req.user.role !== "admin") filter.agentEmail = req.user.email;
    else if (agentId) filter.agentEmail = agentId;

    if (status) filter.status = status;
    if (mode)   filter.emailMode = mode;
    if (from || to) {
      filter.sentAt = {};
      if (from) filter.sentAt.$gte = new Date(from);
      if (to)   filter.sentAt.$lte = new Date(to + "T23:59:59Z");
    }
    if (search) {
      filter.$or = [
        { toEmail:   { $regex: search, $options: "i" } },
        { toName:    { $regex: search, $options: "i" } },
        { subject:   { $regex: search, $options: "i" } },
        { agentName: { $regex: search, $options: "i" } },
      ];
    }

    const total = await EmailLog.countDocuments(filter);
    const logs  = await EmailLog.find(filter).sort({ sentAt: -1 }).skip((p - 1) * l).limit(l).lean();

    res.json({ logs, total, page: p, pages: Math.ceil(total / l) || 1 });
  } catch {
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

router.post("/logs", requireAuth, async (req, res) => {
  try {
    const log = await EmailLog.create({ ...req.body, agentEmail: req.user.email, sentAt: new Date() });
    res.json({ log });
  } catch {
    res.status(500).json({ error: "Failed to save log" });
  }
});

router.delete("/logs/:id", requireAuth, async (req, res) => {
  try {
    if (req.user.role !== "admin")
      return res.status(403).json({ error: "Admin access required" });
    const { ObjectId } = require("mongoose").Types;
    if (!ObjectId.isValid(req.params.id))
      return res.status(400).json({ error: "Invalid id" });
    const result = await EmailLog.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to delete log" });
  }
});

module.exports = router;
