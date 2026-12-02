const crypto = require("crypto");
const SECRET = process.env.SPARKTG_JWT_SECRET || "sparktg-mail-builder-token-secret-change-this";

function getKey() {
  return crypto.createHash("sha256").update(SECRET).digest();
}

function encrypt(text) {
  if (!text) return null;
  const iv  = crypto.randomBytes(12);
  const key = getKey();
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return iv.toString("hex") + ":" + tag.toString("hex") + ":" + enc.toString("hex");
}

function decrypt(data) {
  if (!data) return null;
  try {
    const [ivHex, tagHex, encHex] = data.split(":");
    const key = getKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return decipher.update(Buffer.from(encHex, "hex")) + decipher.final("utf8");
  } catch { return null; }
}

module.exports = { encrypt, decrypt };
