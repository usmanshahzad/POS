import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await connectDB();
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return NextResponse.json({ users });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    await connectDB();
    const data = await req.json();
    const newUser = await User.create(data);
    const safe = newUser.toObject();
    delete safe.password;
    return NextResponse.json(safe, { status: 201 });
  } catch (e) {
    if (e.code === 11000) return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
