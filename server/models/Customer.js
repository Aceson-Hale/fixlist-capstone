import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const customerSchema = new mongoose.Schema(
  {
    // The person who added this customer
    userId: { type: ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);
