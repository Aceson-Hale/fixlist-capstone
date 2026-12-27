import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // "select: false" leaves the hash out of every search unless we ask for it
    password: { type: String, required: true, select: false },
    // Nothing in the app can change this. To make an admin, edit it in MongoDB Atlas.
    role: { type: String, enum: ['worker', 'admin'], default: 'worker' },
  },
  { timestamps: true }
);

// Before saving, replace a new or changed password with its hash
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

export default mongoose.model('User', userSchema);
