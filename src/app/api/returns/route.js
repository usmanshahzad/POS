import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Sale from '@/models/Sale';
import Product from '@/models/Product';
import Return from '@/models/Return';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const returns = await Return.find()
      .populate('originalSale', 'invoiceNumber total')
      .populate('customer', 'name')
      .populate('processedBy', 'name')
      .sort({ createdAt: -1 }).limit(100);
    return NextResponse.json({ returns });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const { saleId, items, refundMethod, notes } = await req.json();
    const sale = await Sale.findById(saleId);
    if (!sale) return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
    let refundAmount = 0;
    for (const item of items) {
      refundAmount += item.unitPrice * item.quantity;
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }
    const ret = await Return.create({ returnNumber: 'RET-' + Date.now(), originalSale: saleId, customer: sale.customer, processedBy: user.id, items, refundAmount, refundMethod, notes, status: 'completed' });
    await Sale.findByIdAndUpdate(saleId, { status: 'refunded' });
    return NextResponse.json(ret, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
