const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/jwt");
const EmailLog = require("../models/EmailLog");

router.get("/stats", requireAuth, async (req, res) => {
  try {
    const { from, to, agentId } = req.query;
    const filter = {};
    if (req.user.role !== "admin") filter.agentEmail = req.user.email;
    else if (agentId) filter.agentEmail = agentId;
    if (from || to) {
      filter.sentAt = {};
      if (from) filter.sentAt.$gte = new Date(from);
      if (to)   filter.sentAt.$lte = new Date(to + "T23:59:59Z");
    }

    const logs = await EmailLog.find(filter).lean();

    const totalSent   = logs.filter(l => l.status === "sent").length;
    const totalFailed = logs.filter(l => l.status === "failed").length;
    const total       = logs.length;
    const successRate = total > 0 ? Math.round((totalSent / total) * 1000) / 10 : 0;

    const modeMap = {};
    logs.forEach(l => { if (l.emailMode) modeMap[l.emailMode] = (modeMap[l.emailMode] || 0) + 1; });
    const byMode = Object.entries(modeMap).map(([mode, count]) => ({ mode, count })).sort((a, b) => b.count - a.count);

    const trend = {};
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      trend[key] = { date: key, sent: 0, failed: 0 };
    }
    logs.forEach(l => {
      const key = new Date(l.sentAt).toISOString().slice(0, 10);
      if (trend[key]) {
        if (l.status === "sent")   trend[key].sent++;
        if (l.status === "failed") trend[key].failed++;
      }
    });
    const dailyTrend = Object.values(trend);

    let byAgent = [];
    if (req.user.role === "admin") {
      const agentMap = {};
      logs.forEach(l => {
        if (!l.agentEmail) return;
        if (!agentMap[l.agentEmail]) agentMap[l.agentEmail] = {
          agentEmail: l.agentEmail, agentId: l.agentEmail,
          name: l.agentName || l.agentEmail, agentName: l.agentName || l.agentEmail,
          sent: 0, failed: 0, lastSentAt: l.sentAt,
        };
        if (l.status === "sent")   agentMap[l.agentEmail].sent++;
        if (l.status === "failed") agentMap[l.agentEmail].failed++;
        if (new Date(l.sentAt) > new Date(agentMap[l.agentEmail].lastSentAt))
          agentMap[l.agentEmail].lastSentAt = l.sentAt;
      });
      byAgent = Object.values(agentMap).sort((a, b) => b.sent - a.sent);
    }

    res.json({ summary: { totalSent, totalFailed, successRate }, byMode, dailyTrend, byAgent });
  } catch {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

module.exports = router;
