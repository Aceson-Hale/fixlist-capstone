import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const STATUSES = ['quoted', 'scheduled', 'done'];

const jobSchema = new mongoose.Schema(
  {
    // The person who created this job
    userId: { type: ObjectId, ref: 'User', required: true, index: true },
    customerId: { type: ObjectId, ref: 'Customer', required: true },
    title: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    status: { type: String, enum: STATUSES, default: 'quoted' },
    price: { type: Number, min: 0 },
    imageUrl: String,
  },
  { timestamps: true }
);

export default mongoose.model('Job', jobSchema);
