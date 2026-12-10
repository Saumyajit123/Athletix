const AuthService = require("../../services/authService");
const ApiError = require("../../utils/apiError");

class AuthController {
  static register = async (req, res, next) => {
    try {
      const result = await AuthService.register(req.body);

      return res.status(201).json({
        success: true,
        message: result.message,
        data: result.user,
      });
    } catch (error) {
      next(error);
    }
  };

  static login = async (req, res, next) => {
    try {
      const { email, password } = req.body;

      const result = await AuthService.login({
        email,
        password,
        deviceInfo: req.headers["user-agent"],
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          secretKey: result.secretKey,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  static refreshToken = async (req, res, next) => {
    try {
      const { refreshToken } = req.body;
      const secretKey = req.headers["x-secret-key"];

      if (!refreshToken) {
        throw new ApiError(400, "Refresh token is required");
      }

      if (!secretKey) {
        throw new ApiError(401, "X-Secret-Key header is required");
      }

      const result = await AuthService.refreshToken({
        refreshToken,
        secretKey,
        deviceInfo: req.headers["user-agent"],
        ipAddress: req.ip,
      });

      return res.status(200).json({
        success: true,
        message: "Token refreshed successfully",
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          secretKey: result.secretKey,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  static logout = async (req, res, next) => {
    try {
      const result = await AuthService.logout({
        userId: req.user._id,
        sessionId: req.session.sessionId,
      });

      return res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };

  static logoutAll = async (req, res, next) => {
    try {
      const result = await AuthService.logoutAll(req.user._id);

      return res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };

  static getProfile = async (req, res, next) => {
    try {
      return res.status(200).json({
        success: true,
        message: "Profile fetched successfully",
        data: req.user,
      });
    } catch (error) {
      next(error);
    }
  };

  static verifyEmailOTP = async (req, res, next) => {
    try {
      const result = await AuthService.verifyEmailOTP({
        email: req.body.email,
        otp: req.body.otp,
      });

      return res.status(200).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static resendEmailOTP = async (req, res, next) => {
    try {
      const result = await AuthService.resendEmailOTP({
        email: req.body.email,
      });

      return res.status(200).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  static updatePlayerProfile = async (req, res, next) => {
    try {
      const player = await AuthService.updatePlayerProfile(
        req.user._id,
        req.validated?.body || req.body,
      );

      return res.status(200).json({
        success: true,
        message: "Player profile updated successfully",
        data: player,
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = AuthController;
