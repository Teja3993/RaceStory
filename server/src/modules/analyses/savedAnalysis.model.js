import mongoose from 'mongoose';

const savedAnalysisSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    meetingKey: {
      type: Number,
      required: true,
      min: 1,
    },
    sessionKey: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    selectedDriverNumbers: {
      type: [Number],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 20,
        message: 'Cannot select more than 20 drivers.',
      },
    },
    momentRefs: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 50,
        message: 'Cannot attach more than 50 moments.',
      },
    },
  },
  {
    timestamps: true,
  },
);

// Compound indexes for fast, strictly owner-scoped queries
savedAnalysisSchema.index({ ownerId: 1, updatedAt: -1 });
savedAnalysisSchema.index({ ownerId: 1, sessionKey: 1 });

export const SavedAnalysis = mongoose.model('SavedAnalysis', savedAnalysisSchema);
