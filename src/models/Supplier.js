import mongoose, { Schema } from 'mongoose';

const SupplierSchema = new Schema({
  name: { type: String, required: true },
  contactPerson: String, email: String, phone: String, address: String, notes: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.models.Supplier || mongoose.model('Supplier', SupplierSchema);
