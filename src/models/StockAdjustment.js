import mongoose, { Schema } from 'mongoose';

const StockAdjustmentSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  type: { type: String, enum: ['increase','decrease','set'], required: true },
  quantity: { type: Number, required: true },
  previousStock: Number, newStock: Number, reason: String,
  adjustedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.models.StockAdjustment || mongoose.model('StockAdjustment', StockAdjustmentSchema);
