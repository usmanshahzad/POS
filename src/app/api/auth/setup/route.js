import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

export async function POST() {
  try {
    await connectDB();
    const existing = await User.findOne({ role: 'admin' });
    if (existing)
      return NextResponse.json({ error: 'Already set up. Use admin@pos.com / admin123' }, { status: 400 });
    await User.create({ name: 'Admin', email: 'admin@pos.com', password: 'admin123', role: 'admin', permissions: ['all'] });
    return NextResponse.json({ message: 'Setup complete! Login: admin@pos.com / admin123' });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
