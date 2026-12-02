const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/jwt");
const Draft = require("../models/Draft");

router.get("/drafts", requireAuth, async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { agentEmail: req.user.email };
    const drafts = await Draft.find(filter).sort({ updatedAt: -1 }).lean();
    res.json({ drafts: drafts.map(d => ({ ...d, id: d.draftId })) });
  } catch {
    res.status(500).json({ error: "Failed to fetch drafts" });
  }
});

router.post("/drafts", requireAuth, async (req, res) => {
  try {
    const { title, emailMode, formState, clientName, clientEmail } = req.body;
    const draft = await Draft.create({
      agentEmail:  req.user.email,
      title:       title      || "Untitled",
      emailMode:   emailMode  || "credentials",
      formState:   formState  || {},
      clientName:  clientName  || undefined,
      clientEmail: clientEmail || undefined,
    });
    res.status(201).json({ draft: { ...draft.toObject(), id: draft.draftId } });
  } catch {
    res.status(500).json({ error: "Failed to create draft" });
  }
});

router.get("/drafts/:id", requireAuth, async (req, res) => {
  try {
    const draft = await Draft.findOne({ draftId: req.params.id }).lean();
    if (!draft) return res.status(404).json({ error: "Not found" });
    if (draft.agentEmail !== req.user.email && req.user.role !== "admin")
      return res.status(403).json({ error: "Forbidden" });
    res.json({ ...draft, id: draft.draftId });
  } catch {
    res.status(500).json({ error: "Failed to fetch draft" });
  }
});

router.put("/drafts/:id", requireAuth, async (req, res) => {
  try {
    const draft = await Draft.findOne({ draftId: req.params.id });
    if (!draft) return res.status(404).json({ error: "Not found" });
    if (draft.agentEmail !== req.user.email && req.user.role !== "admin")
      return res.status(403).json({ error: "Forbidden" });
    const { title, emailMode, formState, clientName, clientEmail } = req.body;
    if (title       !== undefined) draft.title       = title;
    if (emailMode   !== undefined) draft.emailMode   = emailMode;
    if (formState   !== undefined) draft.formState   = formState;
    if (clientName  !== undefined) draft.clientName  = clientName;
    if (clientEmail !== undefined) draft.clientEmail = clientEmail;
    await draft.save();
    res.json({ draft: { ...draft.toObject(), id: draft.draftId } });
  } catch {
    res.status(500).json({ error: "Failed to update draft" });
  }
});

router.delete("/drafts/:id", requireAuth, async (req, res) => {
  try {
    const draft = await Draft.findOne({ draftId: req.params.id });
    if (!draft) return res.status(404).json({ error: "Not found" });
    if (draft.agentEmail !== req.user.email && req.user.role !== "admin")
      return res.status(403).json({ error: "Forbidden" });
    await draft.deleteOne();
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to delete draft" });
  }
});

module.exports = router;
