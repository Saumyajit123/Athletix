class Validation {
  static validate = (schema) => {
    return (req, res, next) => {
      const validationOptions = {
        abortEarly: false,
        allowUnknown: false,
        stripUnknown: false,
        convert: true,
      };

      const validated = {};

      for (const field of ["body", "params", "query"]) {
        if (!schema[field]) continue;

        const { error, value } = schema[field].validate(
          req[field],
          validationOptions,
        );

        if (error) {
          const errors = error.details.map((detail) => ({
            field: detail.path.join("."),
            message: detail.message,
          }));

          return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors,
          });
        }

        validated[field] = value;
      }

      if (validated.body) {
        req.body = validated.body;
      }

      req.validated = {
        ...(req.validated || {}),
        ...validated,
      };

      next();
    };
  };
}

module.exports = Validation;
