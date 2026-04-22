// Vertical API Routes
import express from "express";
const router = express.Router();

router.get("/:vertical/dashboard", (req, res) => {
  // ...fetch KPIs for vertical...
  res.json({ kpis: [] });
});

export default router;
