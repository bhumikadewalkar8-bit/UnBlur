const express = require("express");
const router = express.Router();

const { authUser } = require("../middleware/auth.middleware");
const { chatWithAssistant } = require("../controllers/chat.controllers");

router.post("/", authUser, chatWithAssistant);

module.exports = router;