const express = require("express");
const router = express.Router();

const AuthRoutes = require("../routers/APIs/authRoutes");
const AdminRoutes = require("../routers/APIs/adminRoutes");
const ManagerRoutes = require("../routers/APIs/managerRoutes");
const TournamentRoutes = require("../routers/APIs/tournamentRoutes");
const TeamRoutes = require("../routers/APIs/teamRoutes");
const MatchRoutes = require("../routers/APIs/matchRoute");
const PerformanceRoutes = require("../routers/APIs/performanceRoutes");
const RankingRoutes = require("../routers/APIs/rankingRoutes");
const RecommendationRoutes = require("../routers/APIs/recommendtionRoutes");
const NotificationRoutes = require("../routers/APIs/notificationRoutes");
const AuditLogRoutes = require("../routers/APIs/auditLogRoute");
const DashboardRoutes = require("../routers/APIs/dashboardRoutes");
const TeamAnalyticsRoutes = require("../routers/APIs/teamAnalyticsRoutes");
const TournamentAnalyticsRoutes = require("./APIs/tournamentAnalyticsRoutes");
const CoachAnalyticsRoutes = require("./APIs/coachAnalyticsRoutes");
const PlayerAnalyticsRoutes = require("./APIs/playerAnalyticsRoutes");
const AcademyRoutes = require("./APIs/academyRoutes");
const TrainingProgramRoutes = require("./APIs/trainingProgramRoutes");
const TrainingSessionRoutes = require("./APIs/trainingSessionRoutes");
const TrainingAttendanceRoutes = require("./APIs/trainingAttendanceRoutes");
const PlayerDevelopmentRoutes = require("./APIs/playerDevelopmentRoutes");
const PlayerInjuryRoutes = require("./APIs/playerInjuryRoutes");
const MatchSquadRoutes = require("./APIs/matchSquadRoutes");
const MatchAnalyticsRoutes = require("./APIs/matchAnalyticsRoutes");
const ScoutingRoutes = require("./APIs/scoutingRoutes");
const SportsEventRoutes = require("./APIs/sportsEventRoutes");
const SportsEventAnalyticsRoutes = require("./APIs/sportsEventAnalyticsRoutes");
const EventCertificateRoutes = require("./APIs/eventCertificateRoutes");

router.use("/api/v1", AuthRoutes);
router.use("/api/v2", AdminRoutes);
router.use("/api/v3", ManagerRoutes);
router.use("/api/v4", TournamentRoutes);
router.use("/api/v5", TeamRoutes);
router.use("/api/v6", MatchRoutes);
router.use("/api/v7", PerformanceRoutes);
router.use("/api/v8", RankingRoutes);
router.use("/api/v9", RecommendationRoutes);
router.use("/api/v10", NotificationRoutes);
router.use("/api/v11", AuditLogRoutes);
router.use("/api/v11", DashboardRoutes);
router.use("/api/v12", TeamAnalyticsRoutes);
router.use("/api/v12", TournamentAnalyticsRoutes);
router.use("/api/v12", CoachAnalyticsRoutes);
router.use("/api/v13", PlayerAnalyticsRoutes);
router.use("/api/v14", AcademyRoutes);
router.use("/api/v15", TrainingProgramRoutes);
router.use("/api/v16", TrainingSessionRoutes);
router.use("/api/v17", TrainingAttendanceRoutes);
router.use("/api/v18", PlayerDevelopmentRoutes);
router.use("/api/v19", PlayerInjuryRoutes);
router.use("/api/v20", MatchSquadRoutes);
router.use("/api/v21", MatchAnalyticsRoutes);
router.use("/api/v22", ScoutingRoutes);
router.use("/api/v23", SportsEventRoutes);
router.use("/api/v24", SportsEventAnalyticsRoutes);
router.use("/api/v25", EventCertificateRoutes);

// -----------------------EJS Routes----------------------------------

const AuthEjsRoutes = require("./EJS/authEjsRoutes");
const DashboardEjsRoutes = require("./EJS/dashboardEjsRoutes");
const ProfileEjsRoutes = require("./EJS/profileEjsRoutes");
const ChatEjsRoutes = require("./EJS/chatEjsRoutes");
const TeamEjsRoutes = require("./EJS/teamEjsRoutes");
const TournamentEjsRoutes = require("./EJS/tournamentEjsRoutes");
const MatchEjsRoutes = require("./EJS/matchEjsRoutes");
const PerformanceEjsRoutes = require("./EJS/performanceEjsRoutes");
const RankingEjsRoutes = require("./EJS/rankingEjsRoutes");
const RecommendationEjsRoutes = require("./EJS/recommendationEjsRoutes");
const AcademyEjsRoutes = require("./EJS/academyEjsRoutes");
const UserDirectoryEjsRoutes = require("./EJS/userDirectoryEjsRoutes");
const ReportEjsRoutes = require("./EJS/reportEjsRoutes");
const PortfolioEjsRoutes = require("./EJS/portfolioEjsRoutes");
const TrainingProgramEjsRoutes = require("./EJS/trainingProgramEjsRoutes");
const TrainingSessionEjsRoutes = require("./EJS/trainingSessionEjsRoutes");
const TrainingAttendanceEjsRoutes = require("./EJS/trainingAttendanceEjsRoutes");
const PlayerDevelopmentEjsRoutes = require("./EJS/playerDevelopmentEjsRoutes");
const PlayerInjuryEjsRoutes = require("./EJS/playerInjuryEjsRoutes");
const MatchSquadEjsRoutes = require("./EJS/matchSquadEjsRoutes");
const MatchAnalyticsEjsRoutes = require("./EJS/matchAnalyticsEjsRoutes");
const ScoutingEjsRoutes = require("./EJS/scoutingEjsRoutes");
const SportsEventEjsRoutes = require("./EJS/sportsEventEjsRoutes");
const SportsEventAnalyticsEjsRoutes = require("./EJS/sportsEventAnalyticsEjsRoutes");
const EventCertificateEjsRoutes = require("./EJS/eventCertificateEjsRoutes");



router.use("/", AuthEjsRoutes);
router.use("/", DashboardEjsRoutes);
router.use("/", ProfileEjsRoutes);
router.use("/", ChatEjsRoutes);
router.use("/", RankingEjsRoutes);
router.use("/", RecommendationEjsRoutes);
router.use("/", AcademyEjsRoutes);
router.use("/", UserDirectoryEjsRoutes);
router.use("/", ReportEjsRoutes);
router.use("/", PortfolioEjsRoutes);
router.use("/", TrainingProgramEjsRoutes);
router.use("/", TrainingSessionEjsRoutes);
router.use("/", TrainingAttendanceEjsRoutes);

router.use("/performances", PerformanceEjsRoutes);
router.use("/teams", TeamEjsRoutes);
router.use("/tournaments", TournamentEjsRoutes);
router.use("/matches", MatchEjsRoutes);
router.use("/player-development", PlayerDevelopmentEjsRoutes);
router.use("/player-injuries", PlayerInjuryEjsRoutes);
router.use("/match-squads", MatchSquadEjsRoutes);
router.use("/match-analytics", MatchAnalyticsEjsRoutes);
router.use("/scouting", ScoutingEjsRoutes);
router.use("/sports-events", SportsEventEjsRoutes);
router.use("/sports-event-analytics", SportsEventAnalyticsEjsRoutes);
router.use("/event-certificates", EventCertificateEjsRoutes);



module.exports = router;
