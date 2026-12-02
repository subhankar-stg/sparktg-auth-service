const router = require("express").Router();
const User   = require("../models/User");
const { createToken } = require("../middleware/jwt");

// POST /v1/admin/composer/login
// Body: { email, password }
// Returns: { success, email, name, role, token }
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: "Email and password are required" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)
      return res.status(401).json({ error: "Invalid email or password" });

    if (user.active === false)
      return res.status(403).json({
        error: "Your account has been deactivated. Please contact your administrator.",
      });

    const match = await user.comparePassword(password);
    if (!match)
      return res.status(401).json({ error: "Invalid email or password" });

    const token = createToken(user.email, user.role);

    return res.json({
      success: true,
      email:   user.email,
      name:    user.name,
      role:    user.role,
      token,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
