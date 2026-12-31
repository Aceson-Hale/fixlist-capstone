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
    // The day of the visit, like 2026-12-27. Plain text, so time zones can't shift it.
    scheduledDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    price: { type: Number, min: 0 }, // what I charge
    cost: { type: Number, min: 0 }, // what I spend, like materials
    imageUrl: String,
  },
  { timestamps: true }
);

export default mongoose.model('Job', jobSchema);
