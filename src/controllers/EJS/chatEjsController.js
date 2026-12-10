const ChatEjsService = require("../../services/EJS/chatEjsService");

class ChatEjsController {
  static chatPage = async (req, res, next) => {
    try {
      const [contacts, recentMessages, unreadCount] = await Promise.all([
        ChatEjsService.getContacts(req.user),
        ChatEjsService.getRecentMessages(req.user._id),
        ChatEjsService.getUnreadCount(req.user._id),
      ]);

      return res.render("chat/index", {
        title: "Messages",
        page: "chat",
        activePage: "chat",
        user: req.user,
        contacts,
        recentMessages,
        unreadCount,
        selectedContact: null,
        messages: [],
        error: null,
        csrfToken: req.session.csrfToken,
      });
    } catch (error) {
      next(error);
    }
  };

  static openConversation = async (req, res, next) => {
    try {
      const { receiverId } = req.params;

      const [contacts, messages, unreadCount, recentMessages] =
        await Promise.all([
          ChatEjsService.getContacts(req.user),
          ChatEjsService.getMessages(req.user, receiverId),
          ChatEjsService.getUnreadCount(req.user._id),
          ChatEjsService.getRecentMessages(req.user._id),
        ]);

      const selectedContact = contacts.find(
        (contact) => contact._id.toString() === receiverId,
      );

      if (!selectedContact) {
        return res.status(403).render("errors/403", {
          title: "Access Denied",
          user: req.user,
        });
      }

      return res.render("chat/index", {
        title: `Chat with ${selectedContact.name}`,
        page: "chat",
        activePage: "chat",
        user: req.user,
        contacts,
        messages,
        unreadCount,
        recentMessages,
        selectedContact,
        error: null,
      });
    } catch (error) {
      next(error);
    }
  };

  static sendMessage = async (req, res, next) => {
    try {
      const { receiverId } = req.params;
      const { message } = req.body;

      await ChatEjsService.sendMessage(req.user, receiverId, message);

      return res.redirect(`/chat/${receiverId}`);
    } catch (error) {
      next(error);
    }
  };

  static getContacts = async (req, res, next) => {
    try {
      const contacts = await ChatEjsService.getContacts(req.user);

      return res.json({
        success: true,
        data: contacts,
      });
    } catch (error) {
      next(error);
    }
  };

  static getMessages = async (req, res, next) => {
    try {
      const messages = await ChatEjsService.getMessages(
        req.user,
        req.params.receiverId,
      );

      return res.json({
        success: true,
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  };

  static sendMessageAjax = async (req, res, next) => {
    try {
      const result = await ChatEjsService.sendMessage(
        req.user,
        req.params.receiverId,
        req.body.message,
      );

      return res.status(201).json({
        success: true,
        message: "Message sent successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = ChatEjsController;
