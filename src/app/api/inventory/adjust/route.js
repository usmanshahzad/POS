import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import StockAdjustment from '@/models/StockAdjustment';
import { getTokenFromRequest } from '@/lib/auth';

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const { productId, type, quantity, reason } = await req.json();
    const product = await Product.findById(productId);
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    const prev = product.stock;
    let newStock = prev;
    if (type === 'increase') newStock += parseInt(quantity);
    else if (type === 'decrease') newStock = Math.max(0, newStock - parseInt(quantity));
    else if (type === 'set') newStock = parseInt(quantity);
    await Product.findByIdAndUpdate(productId, { stock: newStock });
    await StockAdjustment.create({ product: productId, type, quantity: parseInt(quantity), previousStock: prev, newStock, reason, adjustedBy: user.id });
    return NextResponse.json({ message: 'Stock adjusted', newStock });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
