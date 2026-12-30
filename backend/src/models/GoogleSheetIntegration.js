const mongoose = require('mongoose');

const googleSheetIntegrationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    googleId: {
      type: String,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      default: '',
    },
    accessTokenEncrypted: {
      type: String,
      default: '',
    },
    refreshTokenEncrypted: {
      type: String,
      default: '',
    },
    tokenExpiry: {
      type: Date,
      default: null,
    },
    spreadsheetId: {
      type: String,
      trim: true,
      default: '',
    },
    spreadsheetName: {
      type: String,
      trim: true,
      default: '',
    },
    isConnected: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GoogleSheetIntegration', googleSheetIntegrationSchema);
