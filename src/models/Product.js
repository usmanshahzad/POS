import mongoose, { Schema } from 'mongoose';

const ProductSchema = new Schema({
  name: { type: String, required: true },
  sku: { type: String, required: true, unique: true },
  barcode: { type: String, sparse: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  subcategory: String,
  costPrice: { type: Number, default: 0 },
  salePrice: { type: Number, required: true },
  taxRate: { type: Number, default: 0 },
  stock: { type: Number, default: 0 },
  minStock: { type: Number, default: 5 },
  unit: { type: String, default: 'pcs' },
  image: String,
  description: String,
  isActive: { type: Boolean, default: true },
  supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier' },
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', ProductSchema);
