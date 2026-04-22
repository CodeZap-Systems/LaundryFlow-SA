import express from "express";

const router = express.Router();
const authController = require("../controllers/auth");

router.post("/register", authController.register);
router.post("/signup", authController.register);
router.post("/login", authController.login);

export default router;
