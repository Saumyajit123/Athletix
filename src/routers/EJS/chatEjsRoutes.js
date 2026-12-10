const express = require("express");
const router = express.Router();

const ChatEjsController = require("../../controllers/EJS/chatEjsController");
const AuthEjsMiddleware = require("../../middlewares/EJS/authEjsMiddleware");
const CsrfEjsMiddleware = require("../../middlewares/EJS/csrfEjsMiddleware");
const ValidateEjsMiddleware = require("../../middlewares/EJS/validateEjsMiddleware");

const {
  chatMessageEjsSchema,
  receiverParamsEjsSchema,
} = require("../../validations/ejsValidation");

router.use(AuthEjsMiddleware.protect);

router.get("/chat", CsrfEjsMiddleware.setToken, ChatEjsController.chatPage);

router.get(
  "/chat/:receiverId",
  CsrfEjsMiddleware.setToken,
  ValidateEjsMiddleware.validate(receiverParamsEjsSchema),
  ChatEjsController.openConversation,
);

router.post(
  "/chat/:receiverId/send",
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(chatMessageEjsSchema),
  ChatEjsController.sendMessage,
);

router.get("/chat-api/contacts", ChatEjsController.getContacts);

router.get(
  "/chat-api/messages/:receiverId",
  ValidateEjsMiddleware.validate(receiverParamsEjsSchema),
  ChatEjsController.getMessages,
);

router.post(
  "/chat-api/messages/:receiverId",
  CsrfEjsMiddleware.verifyToken,
  ValidateEjsMiddleware.validate(chatMessageEjsSchema),
  ChatEjsController.sendMessageAjax,
);

module.exports = router;
