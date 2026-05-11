import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Supplier from '@/models/Supplier';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET() {
  try {
    await connectDB();
    const suppliers = await Supplier.find({ isActive: true }).sort({ name: 1 });
    return NextResponse.json({ suppliers });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const supplier = await Supplier.create(await req.json());
    return NextResponse.json(supplier, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
