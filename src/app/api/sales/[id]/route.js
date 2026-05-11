import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Sale from '@/models/Sale';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req, { params }) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const sale = await Sale.findById(params.id)
      .populate('customer', 'name phone email')
      .populate('cashier', 'name');
    if (!sale) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(sale);
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
