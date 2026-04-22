// Journey API Routes
import express from "express";
const router = express.Router();

router.get("/:userId", (req, res) => {
  // ...fetch journey progress...
  res.json({ currentStage: "FIRST_PAY", reachedStages: [], totalPoints: 350 });
});

export default router;
