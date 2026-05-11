import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import PurchaseOrder from '@/models/PurchaseOrder';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const orders = await PurchaseOrder.find()
      .populate('supplier', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 }).limit(100);
    return NextResponse.json({ orders });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const data = await req.json();
    data.poNumber = 'PO-' + Date.now();
    data.createdBy = user.id;
    const order = await PurchaseOrder.create(data);
    return NextResponse.json(order, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
