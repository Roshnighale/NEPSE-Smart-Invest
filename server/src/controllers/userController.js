/*
 * The logged-in user's own profile.
 * Ownership rule: these handlers only ever use req.user (from the verified
 * token), never a user id from the URL or body, so nobody can edit another
 * person's account.
 */
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/token');
const { logActivity } = require('../models/ActivityLog');

// PATCH /api/users/me
async function updateProfile(req, res) {
  // Only these fields may be changed here (email, role, isActive cannot).
  const updates = {};
  if (req.body.fullName !== undefined) updates.fullName = req.body.fullName;
  if (req.body.phone !== undefined) updates.phone = req.body.phone || '';

  if (Object.keys(updates).length === 0) throw new ApiError(400, 'Nothing to update');

  const user = await User.findByIdAndUpdate(req.user._id, updates, { returnDocument: 'after', runValidators: true });

  logActivity(req, 'PROFILE_UPDATE', user._id);
  res.json({ success: true, message: 'Profile updated', user });
}

// PATCH /api/users/me/password
async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect', [{ field: 'currentPassword', message: 'Current password is incorrect' }]);
  }

  user.password = req.body.newPassword;
  await user.save();

  logActivity(req, 'PASSWORD_CHANGE', user._id);
  // Old tokens are now invalid, so send a fresh one.
  res.json({ success: true, message: 'Password changed successfully', token: signToken(user), user });
}

module.exports = { updateProfile, changePassword };
