const TrainingProgramEjsService = require("../../services/EJS/trainingProgramEjsService");
const {
  createProgramSchema,
  listProgramsSchema,
  reviewProgramSchema,
  enrollmentReviewSchema,
} = require("../../validations/trainingProgramValidation");

class TrainingProgramEjsController {
  static index = async (req, res, next) => {
    try {
      const { error, value } = listProgramsSchema.query.validate(req.query, {
        abortEarly: false,
        convert: true,
      });

      if (error) {
        req.flash("error", error.details.map((e) => e.message).join(", "));
        return res.redirect("/training/programs");
      }

      const result = await TrainingProgramEjsService.getPrograms(
        value,
        req.user,
      );

      return res.render("training/programs/index", {
        title: "Training Programs",
        page: "dashboard",
        activePage: "training-programs",
        user: req.user,
        programs: result.programs,
        pagination: result.pagination,
        filters: result.filters || value,
        success: req.query.success || null,
      });
    } catch (error) {
      next(error);
    }
  };

  static createForm = async (req, res, next) => {
    try {
      const formData = await TrainingProgramEjsService.getFormData(req.user);

      return res.render("training/programs/form", {
        title: "Create Training Program",
        page: "dashboard",
        activePage: "training-programs",
        user: req.user,
        program: null,
        formData,
        formAction: "/training/programs/create",
      });
    } catch (error) {
      next(error);
    }
  };

  static create = async (req, res, next) => {
    try {
      const formData = { ...req.body };

      if (typeof formData.trainingDays === "string") {
        formData.trainingDays = [formData.trainingDays];
      }

      if (typeof formData.coachIds === "string") {
        formData.coachIds = [formData.coachIds];
      }

      if (!formData.trainingDays) {
        formData.trainingDays = [];
      }

      if (!formData.coachIds) {
        formData.coachIds = [];
      }

      const { error, value } = createProgramSchema.body.validate(formData, {
        abortEarly: false,
        convert: true,
      });

      if (error) {
        const messages = error.details
          .map((detail) => detail.message)
          .join(", ");

        req.flash("error", messages);
        return res.redirect("/training/programs/create");
      }

      await TrainingProgramEjsService.createProgram(value, req.user);

      req.flash(
        "success",
        "Training program created successfully and submitted for approval.",
      );

      return res.redirect("/training/programs?success=created");
    } catch (error) {
      next(error);
    }
  };

  static details = async (req, res, next) => {
    try {
      const result = await TrainingProgramEjsService.getDetails(
        req.params.identifier,
        req.user,
      );

      return res.render("training/programs/details", {
        title: result.program.name,
        page: "dashboard",
        activePage: "training-programs",
        user: req.user,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  static review = async (req, res, next) => {
    try {
      const { error, value } = reviewProgramSchema.body.validate(req.body, {
        abortEarly: false,
      });

      if (error) {
        console.error("REVIEW VALIDATION ERROR:", error.details);

        req.flash("error", error.details.map((e) => e.message).join(", "));

        return res.redirect(`/training/programs/${req.params.programId}`);
      }

      console.log("Validated review data:", value);

      const updatedProgram = await TrainingProgramEjsService.reviewProgram(
        req.params.programId,
        value,
        req.user,
      );

      console.log("UPDATED PROGRAM:", {
        id: updatedProgram._id,
        status: updatedProgram.status,
        approvalStatus: updatedProgram.approvalStatus,
        approvedBy: updatedProgram.approvedBy,
        approvedAt: updatedProgram.approvedAt,
      });

      req.flash("success", "Training program reviewed successfully.");

      return res.redirect("/training/programs?success=reviewed");
    } catch (error) {
      console.error("========== REVIEW ERROR ==========");
      console.error(error);
      console.error("==================================");

      next(error);
    }
  };

  static enroll = async (req, res, next) => {
    try {
      await TrainingProgramEjsService.enrollPlayer(
        req.params.programId,
        req.user,
      );

      return res.redirect(
        `/training/programs/${req.params.programId}?success=enrolled`,
      );
    } catch (error) {
      next(error);
    }
  };

  static reviewEnrollment = async (req, res, next) => {
    try {
      const { error, value } = enrollmentReviewSchema.body.validate(req.body);

      if (error) {
        req.flash("error", error.details.map((e) => e.message).join(", "));
        return res.redirect(`/training/programs/${req.params.programId}`);
      }

      await TrainingProgramEjsService.reviewEnrollment(
        req.params.programId,
        req.params.playerId,
        value,
        req.user,
      );

      return res.redirect(
        `/training/programs/${req.params.programId}?success=reviewed`,
      );
    } catch (error) {
      next(error);
    }
  };

  static delete = async (req, res, next) => {
    try {
      await TrainingProgramEjsService.deleteProgram(
        req.params.programId,
        req.user,
      );

      return res.redirect("/training/programs?success=deleted");
    } catch (error) {
      next(error);
    }
  };
}

module.exports = TrainingProgramEjsController;
