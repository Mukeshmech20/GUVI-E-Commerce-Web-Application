const crypto = require('crypto');
const User = require('../models/User');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const { sendToken, clearToken } = require('../middleware/auth');
const { sendEmail, smtpConfigured } = require('../utils/email');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (await User.exists({ email: email.toLowerCase() })) throw ApiError.conflict('An account with this email already exists');
  // Role is never read from the request body: public sign-ups are always customers.
  const user = await User.create({ name, email, password, phone: phone || '' });
  sendToken(res, user);
  created(res, { user }, { message: 'Account created' });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  // Same message for unknown email and wrong password so accounts cannot be enumerated.
  if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
  sendToken(res, user);
  ok(res, { user }, { message: 'Logged in' });
});

exports.logout = (req, res) => {
  clearToken(res);
  ok(res, null, { message: 'Logged out' });
};

exports.me = (req, res) => ok(res, { user: req.user });

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  ok(res, { user: req.user }, { message: 'Profile updated' });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw ApiError.badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
  user.password = req.body.newPassword;
  await user.save();
  sendToken(res, user); // issue a fresh session; older tokens are invalidated by passwordChangedAt
  ok(res, null, { message: 'Password updated' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  const generic = 'If an account exists for that email, a reset link has been sent.';
  if (!user || !user.isActive) return ok(res, null, { message: generic });

  const raw = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });
  const link = `${config.clientUrl}/reset-password/${raw}`;

  let emailed = false;
  try {
    emailed = await sendEmail({
      to: user.email,
      subject: 'Reset your Kadai password',
      text: `Hi ${user.name},\n\nUse this link to set a new password (valid for 30 minutes):\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
    });
  } catch (err) {
    console.error('Password reset email failed:', err.message);
  }

  // Without SMTP there is no way to deliver the link. Outside production we hand it back so the
  // flow can be demonstrated; in production it is never exposed in the response.
  const extra = { message: generic };
  if (!emailed && !config.isProd) {
    extra.devResetLink = link;
    extra.message = 'Email is not configured, so here is your reset link (shown only in development).';
    if (!smtpConfigured()) console.log(`[dev] Password reset link for ${user.email}: ${link}`);
  }
  ok(res, null, extra);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ passwordResetToken: hashed, passwordResetExpires: { $gt: new Date() } }).select('+passwordResetToken +passwordResetExpires');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  sendToken(res, user);
  ok(res, { user }, { message: 'Password reset. You are now logged in.' });
});

