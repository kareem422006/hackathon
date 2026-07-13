const jwt = require('jsonwebtoken');
const httpStatus = require('./httpStatus');
const crypto = require('crypto');

const sendAndRefreshToken = async (userOrTeam, statusCode, res) => {
  const accessToken = jwt.sign({ id: userOrTeam._id }, process.env.JWT_SECRET, {
    expiresIn: '15m'
  });

  const jti = crypto.randomUUID();
  const refreshToken = jwt.sign({ id: userOrTeam._id, jti }, process.env.JWT_SECRET, {
    expiresIn: '20d'
  });

  userOrTeam.refreshJti = jti;
  await userOrTeam.save();

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };

  res.cookie('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: 20 * 24 * 60 * 60 * 1000
  });

  userOrTeam.password = undefined;

  res.status(statusCode).json({
    status: httpStatus.SUCCESS,
    data: { user: userOrTeam, token: accessToken }
  });
};

module.exports = sendAndRefreshToken;