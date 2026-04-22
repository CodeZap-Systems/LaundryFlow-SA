// Route for PrivateProperty feed import
import { Router } from "express";
import { importPrivatePropertyFeed } from "../controllers/privatePropertyController";

const router = Router();
router.post("/import", importPrivatePropertyFeed);
export default router;
