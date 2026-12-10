const express = require("express");
const router = express.Router();

const PlayerInjuryController = require("../../controllers/APIs/playerInjuryController");
const AuthMiddleware = require("../../middlewares/authMiddleware");
const RoleMiddleware = require("../../middlewares/roleMiddleware");
const Validation = require("../../validations/validation");
const {
  createInjurySchema,
  updateInjurySchema,
  getInjurySchema,
  getPlayerInjurySchema,
  listInjuriesSchema,
  recoveryUpdateSchema,
  returnApprovalSchema,
} = require("../../validations/playerInjuryValidation");

router.post(
  "/injury/report",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(createInjurySchema),
  PlayerInjuryController.createInjury,
);

router.get(
  "/injuries",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(listInjuriesSchema),
  PlayerInjuryController.getAllInjuries,
);

router.get(
  "/injury/:injuryId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getInjurySchema),
  PlayerInjuryController.getInjuryById,
);

router.put(
  "/injury/update/:injuryId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(updateInjurySchema),
  PlayerInjuryController.updateInjury,
);

router.post(
  "/injury/recovery/:injuryId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(recoveryUpdateSchema),
  PlayerInjuryController.addRecoveryUpdate,
);

router.put(
  "/injury/return-review/:injuryId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN"),
  Validation.validate(returnApprovalSchema),
  PlayerInjuryController.reviewReturn,
);

router.get(
  "/injury/history/player/:playerId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH", "PLAYER"),
  Validation.validate(getPlayerInjurySchema),
  PlayerInjuryController.getPlayerInjuryHistory,
);

router.delete(
  "/injury/delete/:injuryId",
  AuthMiddleware.protect,
  RoleMiddleware("ADMIN", "MANAGER", "COACH"),
  Validation.validate(getInjurySchema),
  PlayerInjuryController.deleteInjury,
);

module.exports = router;
