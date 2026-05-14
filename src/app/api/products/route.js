import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import { getTokenFromRequest } from '@/lib/auth';
import Category from '@/models/Category';

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const lowStock = searchParams.get('lowStock') === 'true';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const q = { isActive: true };
    if (search) q.$or = [
      { name: { $regex: search, $options: 'i' } },
      { sku: { $regex: search, $options: 'i' } },
      { barcode: { $regex: search, $options: 'i' } },
    ];
    if (category) q.category = category;
    if (lowStock) q.$expr = { $lte: ['$stock', '$minStock'] };

    const total = await Product.countDocuments(q);
    const products = await Product.find(q)
      .populate('category', 'name color')
      .sort({ name: 1 }).skip((page - 1) * limit).limit(limit);

    return NextResponse.json({ products, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const data = await req.json();
    if (!data.sku) data.sku = 'SKU-' + Date.now();
    const product = await Product.create(data);
    return NextResponse.json(product, { status: 201 });
  } catch (e) {
    if (e.code === 11000) return NextResponse.json({ error: 'SKU/barcode already exists' }, { status: 400 });
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
