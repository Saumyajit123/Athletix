const Joi = require("joi");

const registerSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(50).required(),

    email: Joi.string().trim().lowercase().email().required(),

    phone: Joi.string()
      .pattern(/^[1-9]\d{9}$/)
      .required(),

    password: Joi.string()
      .min(8)
      .max(30)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
      .required(),

    role: Joi.string()
      .valid("ADMIN", "MANAGER", "PLAYER", "COACH")
      .default("PLAYER"),

    department: Joi.string().trim().min(2).max(50).when("role", {
      is: "MANAGER",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),

    sports: Joi.array()
      .items(Joi.string().trim().min(2).max(30))
      .min(1)
      .when("role", {
        is: Joi.string().valid("COACH", "PLAYER"),
        then: Joi.required(),
        otherwise: Joi.forbidden(),
      }),

    adminRegistrationKey: Joi.string().when("role", {
      is: "ADMIN",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
  }),
};

const loginSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),

    password: Joi.string().required(),
  }),
};

const refreshSchema = {
  body: Joi.object({
    refreshToken: Joi.string().required(),
  }),
};

const verifyEmailSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),

    otp: Joi.string()
      .length(6)
      .pattern(/^\d{6}$/)
      .required(),
  }),
};

const resendEmailOtpSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
  }),
};

const updatePlayerProfileSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(3).max(50),

    phone: Joi.string().pattern(/^[1-9]\d{9}$/),

    sports: Joi.array()
      .items(
        Joi.string()
          .trim()
          .uppercase()
          .valid(
            "CRICKET",
            "FOOTBALL",
            "BADMINTON",
            "BASKETBALL",
            "TENNIS",
            "SWIMMING",
            "RELAY RACE",
          ),
      )
      .unique()
      .min(1)
      .max(7),
  })
    .min(1)
    .messages({
      "object.min": "At least one profile field is required",
    }),
};

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  verifyEmailSchema,
  resendEmailOtpSchema,
  updatePlayerProfileSchema,
};
