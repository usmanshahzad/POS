import mongoose, { Schema } from 'mongoose';

const SaleItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  sku: String,
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  costPrice: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  discountType: { type: String, enum: ['percent', 'amount'], default: 'percent' },
  taxRate: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  total: { type: Number, required: true },
});

const PaymentSchema = new Schema({
  method: { type: String, enum: ['cash', 'card', 'wallet', 'credit', 'split'], required: true },
  amount: { type: Number, required: true },
  reference: String,
});

const SaleSchema = new Schema({
  invoiceNumber: { type: String, required: true, unique: true },
  customer: { type: Schema.Types.ObjectId, ref: 'Customer' },
  cashier: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [SaleItemSchema],
  subtotal: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 },
  discountType: { type: String, enum: ['percent', 'amount'], default: 'percent' },
  taxAmount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  payments: [PaymentSchema],
  amountPaid: { type: Number, required: true },
  change: { type: Number, default: 0 },
  status: { type: String, enum: ['completed', 'refunded', 'partial_refund', 'void'], default: 'completed' },
  notes: String,
  loyaltyPointsEarned: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.models.Sale || mongoose.model('Sale', SaleSchema);
