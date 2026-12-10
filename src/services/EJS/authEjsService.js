const jwt = require("jsonwebtoken");

const AuthService = require("../authService");

class AuthEjsService {
  static register = async (data) => {
    return AuthService.register(data);
  };

  static login = async (data) => {
    return AuthService.login({
      email: data.email,
      password: data.password,
      deviceInfo: data.deviceInfo,
      ipAddress: data.ipAddress,
    });
  };

  static verifyEmailOTP = async (data) => {
    return AuthService.verifyEmailOTP(data);
  };

  static resendEmailOTP = async (data) => {
    return AuthService.resendEmailOTP(data);
  };

  static logout = async (accessToken, userId) => {
    const decoded = jwt.decode(accessToken);

    if (!decoded?.sessionId) {
      throw new Error("Invalid authentication session");
    }

    return AuthService.logout({
      userId,
      sessionId: decoded.sessionId,
    });
  };
}

module.exports = AuthEjsService;
