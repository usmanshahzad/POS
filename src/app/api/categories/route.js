import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Category from '@/models/Category';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const q = { isActive: true };
    if (search) q.$or = [
      { name: { $regex: search, $options: 'i' } },
      { slug: { $regex: search, $options: 'i' } },
    ];

    const categories = await Category.find(q)
      .sort({ name: 1 }).skip((page - 1) * limit).limit(limit);

    return NextResponse.json({ categories });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const data = await req.json();
    if (!data.slug) data.slug = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
    const cat = await Category.create(data);
    return NextResponse.json(cat, { status: 201 });
  } catch (e) {
    if (e.code === 11000) return NextResponse.json({ error: 'Category already exists' }, { status: 400 });
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
