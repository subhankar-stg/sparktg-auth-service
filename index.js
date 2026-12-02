require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const connectDB = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

connectDB();

// All routes under /v1/admin/composer — matches the Next.js backendApi prefix
app.use("/v1/admin/composer", require("./routes/auth"));
app.use("/v1/admin/composer", require("./routes/users"));

// Health check — Railway / Render use this to confirm the service is alive
app.get("/health", (_req, res) => res.json({ status: "ok", service: "sparktg-auth" }));

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// Export for Vercel serverless. When run directly (local dev), start the server.
if (require.main === module) {
  const PORT = process.env.PORT || 3002;
  app.listen(PORT, () => console.log(`SparkTG Auth Service running on port ${PORT}`));
}

module.exports = app;
