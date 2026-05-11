import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Sale from '@/models/Sale';
import Product from '@/models/Product';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'dashboard';
    const startDate = searchParams.get('startDate') || new Date().toISOString().slice(0, 10);
    const endDate = searchParams.get('endDate') || startDate;
    const start = new Date(startDate);
    const end = new Date(endDate + 'T23:59:59');

    if (type === 'dashboard') {
      const today = new Date(); today.setHours(0,0,0,0);
      const todayEnd = new Date(); todayEnd.setHours(23,59,59,999);
      const [todaySales, allSales, lowStock] = await Promise.all([
        Sale.aggregate([{ $match: { createdAt: { $gte: today, $lte: todayEnd }, status: 'completed' } }, { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }]),
        Sale.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }]),
        Product.countDocuments({ $expr: { $lte: ['$stock', '$minStock'] }, isActive: true }),
      ]);
      const chartData = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const ds = new Date(d); ds.setHours(0,0,0,0);
        const de = new Date(d); de.setHours(23,59,59,999);
        const r = await Sale.aggregate([{ $match: { createdAt: { $gte: ds, $lte: de }, status: 'completed' } }, { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }]);
        chartData.push({ date: ds.toISOString().slice(0,10), total: r[0]?.total || 0, count: r[0]?.count || 0 });
      }
      return NextResponse.json({ todayRevenue: todaySales[0]?.total || 0, todayTransactions: todaySales[0]?.count || 0, totalRevenue: allSales[0]?.total || 0, totalTransactions: allSales[0]?.count || 0, lowStockCount: lowStock, chartData });
    }

    if (type === 'sales') {
      const salesData = await Sale.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end }, status: 'completed' } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, transactions: { $sum: 1 }, profit: { $sum: { $subtract: ['$total', { $sum: { $map: { input: '$items', as: 'i', in: { $multiply: ['$$i.costPrice', '$$i.quantity'] } } } }] } } } },
        { $sort: { _id: 1 } },
      ]);
      const summary = await Sale.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end }, status: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$total' }, totalTransactions: { $sum: 1 }, totalDiscount: { $sum: '$discountAmount' }, totalTax: { $sum: '$taxAmount' } } },
      ]);
      return NextResponse.json({ salesData, summary: summary[0] || {} });
    }

    if (type === 'topProducts') {
      const topProducts = await Sale.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end }, status: 'completed' } },
        { $unwind: '$items' },
        { $group: { _id: '$items.product', name: { $first: '$items.productName' }, quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.total' } } },
        { $sort: { revenue: -1 } }, { $limit: 10 },
      ]);
      return NextResponse.json({ topProducts });
    }

    if (type === 'inventory') {
      const inventory = await Product.find({ isActive: true }).populate('category', 'name').select('name sku stock minStock costPrice salePrice category');
      const totalValue = inventory.reduce((s, p) => s + p.stock * p.costPrice, 0);
      return NextResponse.json({ inventory, lowStock: inventory.filter(p => p.stock <= p.minStock && p.stock > 0), outOfStock: inventory.filter(p => p.stock === 0), totalValue });
    }

    return NextResponse.json({ error: 'Invalid report type' }, { status: 400 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
