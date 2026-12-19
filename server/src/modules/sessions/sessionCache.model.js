import mongoose from 'mongoose';

const sessionCacheSchema = new mongoose.Schema(
  {
    cacheKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    endpoint: {
      type: String,
      required: true,
      trim: true,
    },
    sessionKey: {
      type: Number,
      default: null,
      index: true,
    },
    meetingKey: {
      type: Number,
      default: null,
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    fetchedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index: MongoDB auto-cleans expired cache entries
    },
  },
  {
    timestamps: false,
    versionKey: false,
  },
);

export const SessionCache = mongoose.model('SessionCache', sessionCacheSchema);
