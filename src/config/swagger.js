const swaggerJsdoc = require("swagger-jsdoc");
const fs = require("fs");
const path = require("path");

const options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "Swagger API documentation",
      version: "1.0.0",
      description: "Swagger documentation for APIs.",
    },

    servers: [
      {
        url: "http://localhost:3070",
        description: "Local development server",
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

const swaggerFilePath = path.join(__dirname, "../../swagger.json");

fs.writeFileSync(swaggerFilePath, JSON.stringify(swaggerSpec, null, 2));

console.log("Swagger documentation generated successfully.");

module.exports = swaggerSpec;
