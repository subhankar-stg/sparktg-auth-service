const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/jwt");
const Sender = require("../models/Sender");
const { encrypt, decrypt } = require("../utils/encrypt");

router.get("/sender", requireAuth, async (req, res) => {
  try {
    const sender = await Sender.findOne({ agentEmail: req.user.email }).lean();
    if (!sender || !sender.configured)
      return res.json({ sender: { configured: false, address: null } });
    res.json({ sender: { configured: true, address: sender.address } });
  } catch {
    res.status(500).json({ error: "Failed to fetch sender" });
  }
});

router.get("/sender/password", requireAuth, async (req, res) => {
  try {
    const sender = await Sender.findOne({ agentEmail: req.user.email, configured: true }).lean();
    if (!sender?.appPassword) return res.status(409).json({ error: "NO_APP_PASSWORD" });
    res.json({ password: decrypt(sender.appPassword), address: sender.address || req.user.email });
  } catch {
    res.status(500).json({ error: "Failed to fetch sender password" });
  }
});

router.put("/sender", requireAuth, async (req, res) => {
  try {
    const { appPassword, address } = req.body;
    const raw = (appPassword || "").replace(/\s/g, "");
    if (!raw) return res.status(400).json({ error: "appPassword is required" });

    const encrypted = encrypt(raw);
    await Sender.findOneAndUpdate(
      { agentEmail: req.user.email },
      { appPassword: encrypted, address: address || req.user.email, configured: true },
      { upsert: true, new: true }
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to save sender" });
  }
});

router.delete("/sender", requireAuth, async (req, res) => {
  try {
    await Sender.findOneAndUpdate(
      { agentEmail: req.user.email },
      { appPassword: null, configured: false }
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to remove sender" });
  }
});

async function getSenderPassword(agentEmail) {
  const sender = await Sender.findOne({ agentEmail, configured: true }).lean();
  if (!sender?.appPassword) return null;
  return { password: decrypt(sender.appPassword), address: sender.address || agentEmail };
}

module.exports = router;
module.exports.getSenderPassword = getSenderPassword;
