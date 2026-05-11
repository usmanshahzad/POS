import mongoose, { Schema } from 'mongoose';

const CustomerSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, lowercase: true, sparse: true },
  phone: { type: String, sparse: true },
  address: String,
  notes: String,
  creditBalance: { type: Number, default: 0 },
  loyaltyPoints: { type: Number, default: 0 },
  totalPurchases: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.models.Customer || mongoose.model('Customer', CustomerSchema);
