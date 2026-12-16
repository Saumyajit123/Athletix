const swaggerJsdoc = require("swagger-jsdoc");
const path = require("path");

const options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "Swagger API documentation",
      version: "1.0.0",
      description: "Swagger documentation for Athletix APIs.",
    },

    servers: [
      {
        url:
          process.env.NODE_ENV === "production"
            ? process.env.APP_URL
            : `http://localhost:${process.env.PORT || 3070}`,

        description:
          process.env.NODE_ENV === "production"
            ? "Production server"
            : "Local development server",
      },
    ],

    tags: [
      {
        name: "Authentication",
        description: "Athletix authentication and user account APIs",
      },
    ],

    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your access token.",
        },

        SecretKey: {
          type: "apiKey",
          in: "header",
          name: "X-Secret-Key",
          description: "Your login secret key.",
        },
      },
    },
  },

  apis: [path.join(__dirname, "../routers/APIs/authRoutes.js")],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
