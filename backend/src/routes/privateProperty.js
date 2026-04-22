"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Route for PrivateProperty feed import
const express_1 = require("express");
const privatePropertyController_1 = require("../controllers/privatePropertyController");
const router = (0, express_1.Router)();
router.post("/import", privatePropertyController_1.importPrivatePropertyFeed);
exports.default = router;
//# sourceMappingURL=privateProperty.js.map