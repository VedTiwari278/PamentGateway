const mongoose = require('mongoose');

const googleSheetIntegrationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    externalUserId: {
      type: String,
      trim: true,
      default: 'default',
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
    eventSheets: [
      {
        eventKey: { type: String, required: true, trim: true, lowercase: true },
        tabName: { type: String, required: true, trim: true },
        spreadsheetId: { type: String, trim: true, default: '' },
        headers: { type: [String], default: [] },
        autoSync: { type: Boolean, default: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

googleSheetIntegrationSchema.index({ user: 1, externalUserId: 1 }, { unique: true });

module.exports = mongoose.model('GoogleSheetIntegration', googleSheetIntegrationSchema);
