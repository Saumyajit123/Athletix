const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const generateToken = ({ userId, role}) => {
  const sessionId = crypto.randomUUID();

  const secretKey = crypto.randomBytes(32).toString("hex");

  const accessToken = jwt.sign(
    {
      sub: userId.toString(),
      role,
      sessionId,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || "2h",
    },
  );

  const refreshToken = jwt.sign(
    {
      sub: userId.toString(),
      sessionId,
      type: "refresh",
    },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRY || "7d",
    },
  );

  return {
    sessionId,
    accessToken,
    refreshToken,
    secretKey,
    secretKeyHash: hashToken(secretKey),
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  };
};

module.exports = { generateToken, hashToken };
