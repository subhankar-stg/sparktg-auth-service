const express    = require("express");
const router     = express.Router();
const nodemailer = require("nodemailer");
const { requireAuth } = require("../middleware/jwt");
const EmailLog = require("../models/EmailLog");
const { getSenderPassword } = require("./sender");

function toArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  return val.split(",").map(s => s.trim()).filter(Boolean);
}

router.post("/send", requireAuth, async (req, res) => {
  const { to, toName, cc, bcc, subject, html, emailMode, templateName, clientName, productKeys, attachments, fromName, docNumber } = req.body;

  if (!to || toArray(to).length === 0)
    return res.status(400).json({ error: "Recipient email is required" });
  if (!html)
    return res.status(400).json({ error: "Email HTML is required" });

  const creds = await getSenderPassword(req.user.email);
  if (!creds) return res.status(409).json({ error: "NO_APP_PASSWORD" });

  const toList  = toArray(to);
  const ccList  = toArray(cc);
  const bccList = toArray(bcc);

  const mailAttachments = (attachments || []).map(a => ({
    filename:    a.filename,
    content:     Buffer.from(a.base64, "base64"),
    contentType: a.contentType || "application/octet-stream",
  }));

  const displayFrom = fromName ? `"${fromName}" <${creds.address}>` : creds.address;

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: creds.address, pass: creds.password },
    });

    await transporter.sendMail({
      from:        displayFrom,
      to:          toList,
      cc:          ccList.length  ? ccList  : undefined,
      bcc:         bccList.length ? bccList : undefined,
      subject,
      html,
      encoding:    "base64",
      attachments: mailAttachments,
    });

    await EmailLog.create({
      agentEmail:      req.user.email,
      agentName:       req.user.name || req.user.email,
      toEmail:         toList[0] || "",
      toName:          toName   || "",
      ccEmail:         ccList.join(", "),
      subject,
      emailMode:       emailMode    || "",
      templateName:    templateName || "",
      clientName:      clientName   || "",
      productKeys:     Array.isArray(productKeys) ? productKeys.join(",") : (productKeys || ""),
      fromGmail:       creds.address,
      status:          "sent",
      docNumber:       docNumber || undefined,
      attachmentCount: mailAttachments.length,
      hasPdfDoc:       (attachments || []).some(a => a.contentType === "application/pdf"),
      sentAt:          new Date(),
    });

    return res.status(202).json({ success: true, emailId: Date.now().toString() });

  } catch (err) {
    await EmailLog.create({
      agentEmail:   req.user.email,
      agentName:    req.user.name || req.user.email,
      toEmail:      toList[0] || "",
      subject:      subject || "",
      emailMode:    emailMode || "",
      fromGmail:    creds.address,
      status:       "failed",
      errorMessage: (err.message || "").slice(0, 300),
      sentAt:       new Date(),
    });

    const msg = err.message || "";
    if (msg.includes("535") || msg.includes("Username and Password") || msg.includes("Invalid login"))
      return res.status(401).json({ error: "WRONG_APP_PASSWORD" });
    if (msg.includes("ECONNREFUSED") || msg.includes("ETIMEDOUT"))
      return res.status(503).json({ error: "CONNECTION_FAILED" });
    return res.status(500).json({ error: msg || "Failed to send email" });
  }
});

module.exports = router;
