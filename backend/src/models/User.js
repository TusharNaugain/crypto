const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
  },
  pan: {
    type: String,
    uppercase: true,
    trim: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN format'],
  },
  phone: {
    type: String,
    match: [/^[6-9]\d{9}$/, 'Invalid Indian phone number'],
  },
  financialYear: {
    type: String,
    default: '2024-25',
    enum: ['2022-23', '2023-24', '2024-25', '2025-26'],
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'premium'],
    default: 'free',
  },
  planExpiresAt: Date,
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  lastLogin: Date,
  loginCount: { type: Number, default: 0 },
  profileComplete: { type: Boolean, default: false },
  notifications: {
    email: { type: Boolean, default: true },
    aisAlerts: { type: Boolean, default: true },
    riskAlerts: { type: Boolean, default: true },
    taxDeadlines: { type: Boolean, default: true },
  },
  aisData: {
    reportedSells: { type: Number, default: 0 },
    reportedTDS: { type: Number, default: 0 },
    transactionCount: { type: Number, default: 0 },
    lastSyncAt: Date,
    rawData: mongoose.Schema.Types.Mixed,
  },
}, {
  timestamps: true,
  toJSON: {
    transform(doc, ret) {
      delete ret.password;
      delete ret.emailVerificationToken;
      delete ret.passwordResetToken;
      return ret;
    }
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Check if plan is active
userSchema.methods.isPlanActive = function() {
  if (this.plan === 'free') return true;
  if (!this.planExpiresAt) return false;
  return new Date() < this.planExpiresAt;
};

module.exports = mongoose.model('User', userSchema);
