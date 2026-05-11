import mongoose, { Schema } from 'mongoose';

const ReturnSchema = new Schema({
  returnNumber: { type: String, required: true, unique: true },
  originalSale: { type: Schema.Types.ObjectId, ref: 'Sale', required: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
  processedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    productName: String, quantity: Number, unitPrice: Number, reason: String
  }],
  refundAmount: { type: Number, required: true },
  refundMethod: { type: String, enum: ['cash','card','credit','store_credit'], default: 'cash' },
  status: { type: String, enum: ['pending','approved','completed'], default: 'completed' },
  notes: String,
}, { timestamps: true });

export default mongoose.models.Return || mongoose.model('Return', ReturnSchema);
