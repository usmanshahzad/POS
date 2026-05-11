import mongoose, { Schema } from 'mongoose';

const POItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  productName: String, quantity: Number,
  receivedQuantity: { type: Number, default: 0 },
  unitCost: Number, total: Number,
});

const PurchaseOrderSchema = new Schema({
  poNumber: { type: String, required: true, unique: true },
  supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
  items: [POItemSchema],
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['draft','ordered','partial','received','cancelled'], default: 'draft' },
  expectedDate: Date, receivedDate: Date, notes: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.models.PurchaseOrder || mongoose.model('PurchaseOrder', PurchaseOrderSchema);
