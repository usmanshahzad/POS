import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getTokenFromRequest } from '@/lib/auth';

export async function PUT(req, { params }) {
  try {
    const user = getTokenFromRequest(req);
    if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await connectDB();
    const data = await req.json();
    const existing = await User.findById(params.id);
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    existing.name = data.name;
    existing.email = data.email;
    existing.role = data.role;
    existing.permissions = data.permissions;
    if (data.password) existing.password = data.password;
    await existing.save();
    const safe = existing.toObject();
    delete safe.password;
    return NextResponse.json(safe);
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function DELETE(req, { params }) {
  try {
    const user = getTokenFromRequest(req);
    if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await connectDB();
    await User.findByIdAndUpdate(params.id, { isActive: false });
    return NextResponse.json({ message: 'Deactivated' });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
