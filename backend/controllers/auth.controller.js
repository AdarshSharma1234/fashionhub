const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { success, error } = require('../utils/response');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateOTP,
  slugify
} = require('../utils/token');
const { getFileUrl } = require('../utils/helpers');

const sanitizeUser = (user) => {
  const { password, ...safe } = user;
  return safe;
};

exports.register = async (req, res, next) => {
  try {
    const { first_name, last_name, email, mobile, password } = req.body;
    const emailNorm = String(email).trim().toLowerCase();
    const [existing] = await pool.execute(
      'SELECT email, mobile FROM users WHERE email = ? OR mobile = ? LIMIT 1',
      [emailNorm, mobile]
    );
    if (existing.length) {
      if (existing[0].email === emailNorm) return error(res, 'An account with this email already exists', 409);
      return error(res, 'An account with this mobile number already exists', 409);
    }

    const hashed = await bcrypt.hash(password, 12);
    const otp = generateOTP();
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    const [result] = await pool.execute(
      'INSERT INTO users (first_name, last_name, email, mobile, password, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [first_name, last_name || '', emailNorm, mobile, hashed, 'customer', 'active']
    );

    await pool.execute(
      'INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [emailNorm, otp, 'register', expires]
    );

    const { sendOtp } = require('../services/email.service');
    sendOtp({ to: emailNorm, otp, purpose: 'registration' }).catch(() => {});

    return success(res, { userId: result.insertId, otp: process.env.NODE_ENV === 'development' ? otp : undefined },
      'Registration successful. Please verify OTP.', 201);
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [String(email).trim().toLowerCase()]);

    if (!users.length) return error(res, 'Invalid email or password', 401);
    const user = users[0];

    if (user.status === 'blocked') return error(res, 'Account is blocked', 403);
    if (user.status === 'inactive') return error(res, 'Account is inactive', 403);

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return error(res, 'Invalid email or password', 401);

    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await pool.execute(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))',
      [user.id, refreshToken]
    );

    return success(res, {
      user: sanitizeUser(user),
      accessToken,
      refreshToken
    }, 'Login successful');
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await pool.execute('DELETE FROM refresh_tokens WHERE token = ?', [refreshToken]);
    }
    return success(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return error(res, 'Refresh token required', 400);

    const decoded = verifyRefreshToken(refreshToken);
    const [tokens] = await pool.execute('SELECT * FROM refresh_tokens WHERE token = ? AND user_id = ?',
      [refreshToken, decoded.id]);

    if (!tokens.length) return error(res, 'Invalid refresh token', 401);

    const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [decoded.id]);
    if (!users.length) return error(res, 'User not found', 404);

    const user = users[0];
    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);

    return success(res, { accessToken }, 'Token refreshed');
  } catch (err) {
    return error(res, 'Invalid or expired refresh token', 401);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const [users] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (!users.length) return success(res, null, 'If email exists, OTP has been sent');

    const otp = generateOTP();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    await pool.execute(
      'INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [email, otp, 'forgot_password', expires]
    );

    return success(res, { otp: process.env.NODE_ENV === 'development' ? otp : undefined },
      'OTP sent to your email');
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, new_password } = req.body;
    const [otps] = await pool.execute(
      'SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = ? AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
      [email, otp, 'forgot_password']
    );
    if (!otps.length) return error(res, 'Invalid or expired OTP', 400);

    const hashed = await bcrypt.hash(new_password, 12);
    await pool.execute('UPDATE users SET password = ? WHERE email = ?', [hashed, email]);
    await pool.execute('DELETE FROM otp_verifications WHERE email = ? AND purpose = ?', [email, 'forgot_password']);

    return success(res, null, 'Password reset successful');
  } catch (err) {
    next(err);
  }
};

exports.verifyOtp = async (req, res, next) => {
  try {
    const { email, otp, purpose = 'register' } = req.body;
    const [otps] = await pool.execute(
      'SELECT * FROM otp_verifications WHERE email = ? AND otp = ? AND purpose = ? AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
      [email, otp, purpose]
    );
    if (!otps.length) return error(res, 'Invalid or expired OTP', 400);

    if (purpose === 'register') {
      await pool.execute('UPDATE users SET status = ? WHERE email = ?', ['active', email]);
    }

    await pool.execute('DELETE FROM otp_verifications WHERE email = ? AND purpose = ?', [email, purpose]);
    return success(res, null, 'OTP verified successfully');
  } catch (err) {
    next(err);
  }
};

exports.resendOtp = async (req, res, next) => {
  try {
    const { email, purpose = 'register' } = req.body;
    const otp = generateOTP();
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    await pool.execute(
      'INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)',
      [email, otp, purpose, expires]
    );

    return success(res, { otp: process.env.NODE_ENV === 'development' ? otp : undefined }, 'OTP resent');
  } catch (err) {
    next(err);
  }
};

exports.verifyEmail = async (req, res, next) => {
  return exports.verifyOtp(req, res, next);
};

exports.changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    const [users] = await pool.execute('SELECT password FROM users WHERE id = ?', [req.user.id]);
    const valid = await bcrypt.compare(current_password, users[0].password);
    if (!valid) return error(res, 'Current password is incorrect', 400);

    const hashed = await bcrypt.hash(new_password, 12);
    await pool.execute('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
    return success(res, null, 'Password changed successfully');
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!users.length) return error(res, 'User not found', 404);
    const user = sanitizeUser(users[0]);
    if (user.profile_image) user.profile_image = getFileUrl(req, user.profile_image, 'profiles');
    return success(res, user, 'Profile fetched');
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { first_name, last_name, mobile } = req.body;
    await pool.execute(
      'UPDATE users SET first_name = ?, last_name = ?, mobile = ? WHERE id = ?',
      [first_name, last_name, mobile, req.user.id]
    );
    return exports.getProfile(req, res, next);
  } catch (err) {
    next(err);
  }
};

exports.uploadProfileImage = async (req, res, next) => {
  try {
    if (!req.file) return error(res, 'No image uploaded', 400);
    await pool.execute('UPDATE users SET profile_image = ? WHERE id = ?', [req.file.filename, req.user.id]);
    return success(res, { profile_image: getFileUrl(req, req.file.filename, 'profiles') }, 'Profile image updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteProfileImage = async (req, res, next) => {
  try {
    await pool.execute('UPDATE users SET profile_image = NULL WHERE id = ?', [req.user.id]);
    return success(res, null, 'Profile image deleted');
  } catch (err) {
    next(err);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    await pool.execute('UPDATE users SET status = ? WHERE id = ?', ['inactive', req.user.id]);
    return success(res, null, 'Account deleted');
  } catch (err) {
    next(err);
  }
};
