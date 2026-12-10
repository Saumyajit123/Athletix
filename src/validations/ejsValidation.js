const Joi = require("joi");
const mongoose = require("mongoose");

const registerEjsSchema = {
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

    role: Joi.string().valid("MANAGER", "COACH", "PLAYER").default("PLAYER"),

    department: Joi.string().trim().min(2).max(50).when("role", {
      is: "MANAGER",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),

    sports: Joi.alternatives()
      .try(
        Joi.array().items(Joi.string().trim().min(2).max(30)).min(1),
        Joi.string().trim().min(2).max(30),
      )
      .when("role", {
        is: Joi.string().valid("COACH", "PLAYER"),
        then: Joi.required(),
        otherwise: Joi.forbidden(),
      }),
  }).unknown(false),
};

const loginEjsSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    password: Joi.string().min(1).max(100).required(),
  }).unknown(false),
};

const verifyEmailEjsSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
    otp: Joi.string()
      .length(6)
      .pattern(/^\d{6}$/)
      .required(),
  }).unknown(false),
};

const resendOtpEjsSchema = {
  body: Joi.object({
    email: Joi.string().trim().lowercase().email().required(),
  }).unknown(false),
};

const chatMessageEjsSchema = {
  params: Joi.object({
    receiverId: Joi.string()
      .custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
          return helpers.error("any.invalid");
        }
        return value;
      })
      .required(),
  }),
  body: Joi.object({
    message: Joi.string().trim().min(1).max(2000).required(),
  }).unknown(false),
};

const receiverParamsEjsSchema = {
  params: Joi.object({
    receiverId: Joi.string()
      .custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
          return helpers.error("any.invalid");
        }
        return value;
      })
      .required(),
  }),
};

module.exports = {
  registerEjsSchema,
  loginEjsSchema,
  verifyEmailEjsSchema,
  resendOtpEjsSchema,
  chatMessageEjsSchema,
  receiverParamsEjsSchema,
};
