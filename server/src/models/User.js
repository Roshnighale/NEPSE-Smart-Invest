/*
 * User model — one collection for both normal users and administrators.
 * The "role" field decides what each account is allowed to do.
 */
const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_MINUTES = 15;

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 100,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false, // never returned by queries unless asked for explicitly
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      match: [/^$|^9\d{9}$/, 'Phone must be a 10-digit Nepali mobile number starting with 9'],
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: Date,
    passwordChangedAt: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

// Hash the password whenever it is created or changed.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
  // Older login tokens become invalid after a password change (1s back-dated
  // so the token issued right after the change is still accepted).
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

/** Check a plain password against the stored hash. */
userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

/** True if the password was changed after the JWT was issued. */
userSchema.methods.changedPasswordAfter = function changedPasswordAfter(jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt) return false;
  return jwtIssuedAtSeconds * 1000 < this.passwordChangedAt.getTime();
};

/**
 * Create a one-time password-reset token.
 * The plain token is emailed to the user; only its SHA-256 hash is stored.
 */
userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const plainToken = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(plainToken).digest('hex');
  this.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000);
  return plainToken;
};

// Remove private fields whenever a user is sent as JSON.
userSchema.set('toJSON', {
  versionKey: false,
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.password;
    delete ret.passwordChangedAt;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    return ret;
  },
});

userSchema.statics.hashResetToken = (plainToken) => crypto.createHash('sha256').update(plainToken).digest('hex');
userSchema.statics.RESET_TOKEN_MINUTES = RESET_TOKEN_MINUTES;

module.exports = mongoose.model('User', userSchema);
