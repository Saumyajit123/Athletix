require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const path = require("path");
const session = require("express-session");
const flash = require("connect-flash");

const logger = require("./utils/logger");
const { errorHandler, notFound } = require("./middlewares/errorMiddleware");
const indexRouter = require("../src/routers/index");
const CsrfEjsMiddleware = require("./middlewares/EJS/csrfEjsMiddleware");
const DBConnect = require("./config/dbConnect");

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],

        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
        ],

        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
          "https://fonts.googleapis.com",
        ],

        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
          "https://cdn.jsdelivr.net",
          "data:",
        ],

        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://res.cloudinary.com",
          "https://images.unsplash.com",
        ],

        connectSrc: ["'self'", "ws:", "wss:"],

        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
      },
    },
  }),
);

const allowedOrigins = [
  "http://localhost:3070",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
];

const frontendOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((origin) => origin.trim())
  : allowedOrigins;

app.use(
  cors({
    origin: frontendOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-secret-key"],
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "../public")));

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from the environment");
}

const sessionMiddleware = session({
  name: "athletix.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,

  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
  },
});

app.use(sessionMiddleware);

// Flash Messages
app.use(flash());

// Make flash messages available to every EJS view
app.use((req, res, next) => {
  res.locals.getFlashMessages = (type) => req.flash(type);
  next();
});

app.use(
  morgan("combined", {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  }),
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/favicon.ico", (req, res) => {
  return res.redirect(302, "/favicon.svg");
});

app.use(CsrfEjsMiddleware.setToken);

app.use(async (req, res, next) => {
  try {
    await DBConnect();
    next();
  } catch (error) {
    logger.error("Database unavailable", {
      message: error.message,
      path: req.originalUrl,
    });

    next(error);
  }
});

app.use(indexRouter);

app.use(errorHandler);
app.use(notFound);

module.exports = app;
module.exports.sessionMiddleware = sessionMiddleware;
