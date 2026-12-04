const router = require("express").Router();
const bcrypt = require("bcryptjs");
const User   = require("../models/User");
const { requireAuth, requireAdmin } = require("../middleware/jwt");

// All user-management routes require a valid token + admin role
router.use("/users", requireAuth, requireAdmin);

// GET /v1/admin/composer/users  — list all users
router.get("/users", async (_req, res) => {
  try {
    const users = await User.find({}, "-password -__v").lean();
    return res.json({ users });
  } catch (err) {
    console.error("List users error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /v1/admin/composer/users  — create a new agent
// Body: { name, email, password, role? }
router.post("/users", async (req, res) => {
  try {
    const { name, email, password, role = "user" } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: "name, email and password are required" });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists)
      return res.status(409).json({ error: "Email already registered" });

    const user = new User({ name, email, password, role });
    await user.save();

    return res.status(201).json({ success: true, user: user.toSafeObject() });
  } catch (err) {
    console.error("Create user error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /v1/admin/composer/users  — update role or active flag
// Body: { email, role? , active? }
router.patch("/users", async (req, res) => {
  try {
    const { email, role, active } = req.body;
    if (!email) return res.status(400).json({ error: "email is required" });

    const target = await User.findOne({ email: email.toLowerCase() });
    if (!target) return res.status(404).json({ error: "User not found" });

    // Last-admin guard — cannot demote or deactivate last admin
    if (target.role === "admin" && (role === "user" || active === false)) {
      const adminCount = await User.countDocuments({ role: "admin", active: true });
      if (adminCount <= 1)
        return res.status(409).json({ error: "Cannot demote or deactivate the last admin" });
    }

    if (role   !== undefined) target.role   = role;
    if (active !== undefined) target.active = active;
    await target.save();

    return res.json({ success: true, user: target.toSafeObject() });
  } catch (err) {
    console.error("Update user error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /v1/admin/composer/users  — remove an agent
// Body: { email }
router.delete("/users", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email is required" });

    const target = await User.findOne({ email: email.toLowerCase() });
    if (!target) return res.status(404).json({ error: "User not found" });

    // Last-admin guard
    if (target.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1)
        return res.status(409).json({ error: "Cannot delete the last admin" });
    }

    await User.deleteOne({ email: email.toLowerCase() });
    return res.json({ success: true });
  } catch (err) {
    console.error("Delete user error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
