// Migrates users from sparktg-users.json → MongoDB
// Run once: node scripts/migrate.js path/to/sparktg-users.json
//
// Passwords are already bcrypt-hashed in the JSON — stored as-is in MongoDB.
// Existing email addresses in MongoDB are skipped (safe to re-run).

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const fs       = require("fs");
const path     = require("path");

const jsonPath  = process.argv[2] || path.join(__dirname, "../../sparktg-react-website/sparktg-users.json");

async function migrate() {
  if (!fs.existsSync(jsonPath)) {
    console.error("File not found:", jsonPath);
    process.exit(1);
  }

  const users = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log(`Found ${users.length} users in JSON file`);

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");

  // Use raw collection to insert pre-hashed passwords (bypass the pre-save hook)
  const col = mongoose.connection.collection("users");

  let inserted = 0, skipped = 0;
  for (const u of users) {
    if (!u.email || !u.password) { skipped++; continue; }
    const exists = await col.findOne({ email: u.email.toLowerCase() });
    if (exists) { console.log(`  SKIP (exists): ${u.email}`); skipped++; continue; }

    await col.insertOne({
      name:            u.name  || u.email,
      email:           u.email.toLowerCase(),
      password:        u.password,          // already bcrypt — no re-hash
      role:            u.role   || "user",
      active:          u.active !== false,
      gmailAppPassword:u.gmailAppPassword || "",
      createdAt:       new Date(),
      updatedAt:       new Date(),
    });
    console.log(`  OK: ${u.email} (${u.role || "user"})`);
    inserted++;
  }

  console.log(`\nDone — inserted: ${inserted}, skipped: ${skipped}`);
  await mongoose.disconnect();
}

migrate().catch(err => { console.error(err); process.exit(1); });
