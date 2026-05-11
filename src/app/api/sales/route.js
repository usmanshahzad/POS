import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Sale from '@/models/Sale';
import Product from '@/models/Product';
import Customer from '@/models/Customer';
import User from '@/models/User';
import { getTokenFromRequest } from '@/lib/auth';

function genInvoice() {
  return 'INV-' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '-' + String(Math.floor(Math.random()*9000)+1000);
}

export async function GET(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const q = {};
    if (status) q.status = status;
    if (search) q.invoiceNumber = { $regex: search, $options: 'i' };
    if (startDate || endDate) {
      q.createdAt = {};
      if (startDate) q.createdAt.$gte = new Date(startDate);
      if (endDate) q.createdAt.$lte = new Date(endDate + 'T23:59:59');
    }

    const total = await Sale.countDocuments(q);
    const sales = await Sale.find(q)
      .populate('customer', 'name phone')
      .populate('cashier', 'name')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
    return NextResponse.json({ sales, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const data = await req.json();
    data.invoiceNumber = genInvoice();
    data.cashier = user.id;

    for (const item of data.items) {
      const product = await Product.findById(item.product);
      if (!product) return NextResponse.json({ error: 'Product not found: ' + item.productName }, { status: 400 });
      if (product.stock < item.quantity) return NextResponse.json({ error: 'Insufficient stock: ' + product.name }, { status: 400 });
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    if (data.customer) {
      const pts = Math.floor(data.total / 10);
      await Customer.findByIdAndUpdate(data.customer, {
        $inc: { totalPurchases: 1, totalSpent: data.total, loyaltyPoints: pts }
      });
      data.loyaltyPointsEarned = pts;
    }

    const sale = await Sale.create(data);
    const populated = await Sale.findById(sale._id)
      .populate('customer', 'name phone')
      .populate('cashier', 'name');
    return NextResponse.json(populated, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
