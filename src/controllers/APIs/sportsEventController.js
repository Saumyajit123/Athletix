const SportsEventService = require("../../services/sportsEventService");

class SportsEventController {
  static createEvent = async (req, res, next) => {
    try {
      const data = await SportsEventService.createEvent(req.body, req.user);

      return res.status(201).json({
        success: true,
        message: "Sports event created successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllEvents = async (req, res, next) => {
    try {
      const data = await SportsEventService.getAllEvents(req.query, req.user);

      return res.status(200).json({
        success: true,
        message: "Sports events fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getEventById = async (req, res, next) => {
    try {
      const data = await SportsEventService.getEventById(
        req.params.eventId,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Sports event fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static updateEvent = async (req, res, next) => {
    try {
      const data = await SportsEventService.updateEvent(
        req.params.eventId,
        req.body,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Sports event updated successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewEvent = async (req, res, next) => {
    try {
      const data = await SportsEventService.reviewEvent(
        req.params.eventId,
        req.body,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Event review completed successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static deleteEvent = async (req, res, next) => {
    try {
      const data = await SportsEventService.deleteEvent(
        req.params.eventId,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Sports event deleted successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static registerPlayer = async (req, res, next) => {
    try {
      const data = await SportsEventService.registerPlayer(
        req.params.eventId,
        req.body,
        req.user,
      );

      return res.status(201).json({
        success: true,
        message: "Player registered successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static reviewRegistration = async (req, res, next) => {
    try {
      const data = await SportsEventService.reviewRegistration(
        req.params.eventId,
        req.params.playerId,
        req.body,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Player registration reviewed successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static getParticipants = async (req, res, next) => {
    try {
      const data = await SportsEventService.getParticipants(
        req.params.eventId,
        req.query,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Event participants fetched successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };

  static cancelRegistration = async (req, res, next) => {
    try {
      const data = await SportsEventService.cancelRegistration(
        req.params.eventId,
        req.user,
      );

      return res.status(200).json({
        success: true,
        message: "Event registration cancelled successfully",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = SportsEventController;
