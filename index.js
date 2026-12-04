require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const connectDB = require("./db");

const app = express();

app.use(cors());
app.use(express.json({ limit: "25mb" }));

connectDB();

const prefix = "/v1/admin/composer";
app.use(prefix, require("./routes/auth"));
app.use(prefix, require("./routes/users"));
app.use(prefix, require("./routes/profile"));
app.use(prefix, require("./routes/drafts"));
app.use(prefix, require("./routes/sender"));
app.use(prefix, require("./routes/send"));
app.use(prefix, require("./routes/logs"));
app.use(prefix, require("./routes/stats"));
app.use(prefix, require("./routes/docNumber"));

app.get("/health", (_req, res) => res.json({ status: "ok", service: "sparktg-composer" }));
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

if (require.main === module) {
  const PORT = process.env.PORT || 3002;
  app.listen(PORT, () => console.log(`SparkTG Composer Service running on port ${PORT}`));
}

module.exports = app;
