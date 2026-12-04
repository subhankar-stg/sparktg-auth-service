const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/jwt");
const User = require("../models/User");

// GET /profile — return current user's signature fields
router.get("/profile", requireAuth, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.user.email }).lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({
      name:  user.name  || "",
      title: user.signature?.title ?? "Sales Manager",
      phone: user.signature?.phone ?? "",
      email: user.signature?.email ?? user.email ?? "",
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

// PATCH /profile — save signature fields
router.patch("/profile", requireAuth, async (req, res) => {
  try {
    const { name, title, phone, email } = req.body;
    const update = {};
    if (name  !== undefined) update.name              = name;
    if (title !== undefined) update["signature.title"] = title;
    if (phone !== undefined) update["signature.phone"] = phone;
    if (email !== undefined) update["signature.email"] = email;

    await User.updateOne({ email: req.user.email }, { $set: update });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to update profile" });
  }
});

module.exports = router;
