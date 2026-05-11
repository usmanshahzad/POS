import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { signToken } from '@/lib/auth';

export async function POST(req) {
  try {
    await connectDB();
    const { email, password } = await req.json();
    const user = await User.findOne({ email, isActive: true });
    if (!user || !(await user.comparePassword(password)))
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    user.lastLogin = new Date();
    await user.save();
    const token = signToken({ id: user._id, email: user.email, role: user.role, name: user.name });
    return NextResponse.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, permissions: user.permissions }
    });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
