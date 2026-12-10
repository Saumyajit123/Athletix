const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/user");
const Session = require("../models/session");
const ChatEjsService = require("../services/EJS/chatEjsService");

let io;

const initializeSocket = (httpServer, sessionMiddleware) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(",").map((origin) => origin.trim())
        : [
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:5050",
            "http://localhost:5000",
          ],
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  if (sessionMiddleware) {
    io.engine.use(sessionMiddleware);
  }

  io.use(async (socket, next) => {
    try {
      let accessToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(" ")[1];

      let secretKey =
        socket.handshake.auth?.secretKey ||
        socket.handshake.headers["x-secret-key"];

      const sessionAuth = socket.request.session?.auth;

      if (sessionAuth) {
        accessToken = sessionAuth.accessToken;
        secretKey = sessionAuth.secretKey;
      }

      if (!accessToken || !secretKey) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET, {
        algorithms: ["HS256"],
      });

      const session = await Session.findOne({
        sessionId: decoded.sessionId,
        userId: decoded.sub,
        revokedAt: null,
        expiresAt: {
          $gt: new Date(),
        },
      });

      if (!session) {
        return next(new Error("Session expired or revoked"));
      }

      const suppliedHash = crypto
        .createHash("sha256")
        .update(secretKey)
        .digest();

      const storedHash = Buffer.from(session.secretKeyHash, "hex");

      if (
        suppliedHash.length !== storedHash.length ||
        !crypto.timingSafeEqual(suppliedHash, storedHash)
      ) {
        return next(new Error("Invalid session secret"));
      }

      const user = await User.findOne({
        _id: decoded.sub,
        accountStatus: "ACTIVE",
        approvalStatus: "APPROVED",
        isDeleted: false,
      }).select("-passwordHash");

      if (!user) {
        return next(new Error("User inactive or not approved"));
      }

      socket.user = user;
      socket.authSession = session;

      next();
    } catch (error) {
      next(new Error("Socket authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();

    socket.join(`user:${userId}`);

    socket.emit("socket:connected", {
      success: true,
      message: "Connected to Athletix",
      userId,
    });

    socket.on("chat:send", async (payload, callback) => {
      try {
        const { receiverId, message } = payload || {};

        const savedMessage = await ChatEjsService.sendMessage(
          socket.user,
          receiverId,
          message,
        );

        const messageData = savedMessage.toObject
          ? savedMessage.toObject()
          : savedMessage;

        io.to(`user:${receiverId}`).emit("chat:message", messageData);

        io.to(`user:${userId}`).emit("chat:message", messageData);

        if (typeof callback === "function") {
          callback({
            success: true,
            data: messageData,
          });
        }
      } catch (error) {
        if (typeof callback === "function") {
          callback({
            success: false,
            message: error.message,
          });
        }
      }
    });

    socket.on("chat:read", async (payload, callback) => {
      try {
        const { senderId } = payload || {};

        const result = await ChatEjsService.markMessagesRead(
          socket.user,
          senderId,
        );

        io.to(`user:${senderId}`).emit("chat:read", {
          readerId: userId,
          senderId,
          modifiedCount: result.modifiedCount,
        });

        if (typeof callback === "function") {
          callback({
            success: true,
            data: result,
          });
        }
      } catch (error) {
        if (typeof callback === "function") {
          callback({
            success: false,
            message: error.message,
          });
        }
      }
    });

    socket.on("chat:typing:start", async (payload) => {
      try {
        const { receiverId } = payload || {};

        await ChatEjsService.canChat(socket.user, receiverId);

        io.to(`user:${receiverId}`).emit("chat:typing:start", {
          senderId: userId,
          senderName: socket.user.name,
        });
      } catch (error) {
        socket.emit("chat:error", {
          message: error.message,
        });
      }
    });

    socket.on("chat:typing:stop", async (payload) => {
      try {
        const { receiverId } = payload || {};

        await ChatEjsService.canChat(socket.user, receiverId);

        io.to(`user:${receiverId}`).emit("chat:typing:stop", {
          senderId: userId,
        });
      } catch (error) {
        socket.emit("chat:error", {
          message: error.message,
        });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(`Athletix socket disconnected: ${userId}`, reason);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }

  return io;
};

module.exports = {
  initializeSocket,
  getIO,
};
