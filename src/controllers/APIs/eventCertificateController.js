const EventCertificateService = require("../../services/eventCertificateService");

class EventCertificateController {
  static createCertificate = async (req, res, next) => {
    try {
      const certificate = await EventCertificateService.createCertificate({
        data: req.body,
        user: req.user,
      });

      return res.status(201).json({
        success: true,
        message: "Certificate issued successfully",
        data: certificate,
      });
    } catch (error) {
      next(error);
    }
  };

  static getAllCertificates = async (req, res, next) => {
    try {
      const result = await EventCertificateService.getAllCertificates({
        query: req.query,
        user: req.user,
      });

      return res.status(200).json({
        success: true,
        message: "Certificates fetched successfully",
        data: result.certificates,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static getCertificateById = async (req, res, next) => {
    try {
      const certificate = await EventCertificateService.getCertificateById({
        certificateId: req.params.certificateId,
        user: req.user,
      });

      return res.status(200).json({
        success: true,
        message: "Certificate fetched successfully",
        data: certificate,
      });
    } catch (error) {
      next(error);
    }
  };

  static getPlayerCertificates = async (req, res, next) => {
    try {
      const result = await EventCertificateService.getPlayerCertificates({
        playerId: req.params.playerId,
        query: req.query,
        user: req.user,
      });

      return res.status(200).json({
        success: true,
        message: "Player certificates fetched successfully",
        data: result.certificates,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  static revokeCertificate = async (req, res, next) => {
    try {
      const certificate = await EventCertificateService.revokeCertificate({
        certificateId: req.params.certificateId,
        reason: req.body.reason,
        user: req.user,
      });

      return res.status(200).json({
        success: true,
        message: "Certificate revoked successfully",
        data: certificate,
      });
    } catch (error) {
      next(error);
    }
  };

  static verifyCertificate = async (req, res, next) => {
    try {
      const certificate = await EventCertificateService.verifyCertificate({
        certificateId: req.params.certificateId,
      });

      return res.status(200).json({
        success: true,
        message: certificate.valid
          ? "Certificate is valid"
          : "Certificate has been revoked",
        data: certificate,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = EventCertificateController;
