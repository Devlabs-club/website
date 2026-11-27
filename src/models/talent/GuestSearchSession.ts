import mongoose from 'mongoose';

const GuestPreviewCandidateSchema = new mongoose.Schema(
  {
    previewId: { type: String, required: true },
    builderId: { type: mongoose.Schema.Types.ObjectId, ref: 'BuilderProfile', required: true },
    anonymousLabel: { type: String, required: true },
    matchScore: { type: Number, min: 0, max: 100, required: true },
    matchLabel: { type: String, required: true },
    roleType: { type: String, default: null },
    topSkills: [{ type: String }],
    proofSummary: { type: String, default: null },
    availabilitySummary: { type: String, default: null },
    whyTheyMatch: { type: String, default: null },
  },
  { _id: false }
);

const GuestSearchSessionSchema = new mongoose.Schema(
  {
    guestSessionId: { type: String, required: true, index: true },
    query: { type: String, required: true },
    roleTitle: { type: String, default: null },
    skillsNeeded: [{ type: String }],
    salary: { type: String, default: null },
    criteria: { type: mongoose.Schema.Types.Mixed, default: {} },
    refinements: [{ type: String }],
    candidates: [GuestPreviewCandidateSchema],
    resultCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['results', 'partial', 'empty', 'error'],
      default: 'empty',
    },
    claimedByFounderId: { type: String, default: null, index: true },
    claimedJobId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', default: null },
    claimedAt: { type: Date, default: null },
    ipHash: { type: String, default: null, index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

GuestSearchSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default (mongoose.models.GuestSearchSession as mongoose.Model<any>) ||
  mongoose.model('GuestSearchSession', GuestSearchSessionSchema);
