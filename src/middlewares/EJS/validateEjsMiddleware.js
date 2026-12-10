class ValidateEjsMiddleware {
  static validate = (schema) => {
    return (req, res, next) => {
      try {
        const validatedData = {};

        for (const segment of ["body", "params", "query"]) {
          if (!schema[segment]) continue;

          const { error, value } = schema[segment].validate(req[segment], {
            abortEarly: false,
            allowUnknown: true,
            stripUnknown: false,
          });

          if (error) {
            const errors = error.details.map((detail) => detail.message);

            return res.status(400).render("error", {
              title: "Validation Error",
              message: errors.join(", "),
              statusCode: 400,
              user: req.user || null,
            });
          }

          validatedData[segment] = value;
        }

        res.locals.validatedData = validatedData;

        next();
      } catch (error) {
        next(error);
      }
    };
  };
}

module.exports = ValidateEjsMiddleware;
