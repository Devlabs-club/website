import mongoose from 'mongoose';

const PublicWrappedSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true, unique: true, index: true },
    report: { type: mongoose.Schema.Types.Mixed, required: true },
    localAnalysisVersion: { type: String, default: null },
    consent: {
      approvedAt: { type: Date, default: null },
      rawContentUploaded: { type: Boolean, required: true, default: false },
    },
  },
  { timestamps: true }
);

export default (mongoose.models.PublicWrapped as mongoose.Model<any>) ||
  mongoose.model('PublicWrapped', PublicWrappedSchema);
