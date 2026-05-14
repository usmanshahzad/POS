import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import PurchaseOrder from '@/models/PurchaseOrder';
import Product from '@/models/Product';
import StockAdjustment from '@/models/StockAdjustment';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(req, { params }) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const order = await PurchaseOrder.findById(params.id)
      .populate('supplier', 'name email phone')
      .populate('createdBy', 'name')
      .populate('items.product', 'name sku stock');
    if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(order);
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function PUT(req, { params }) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const data = await req.json();
    const order = await PurchaseOrder.findById(params.id);
    if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (order.status === 'received') return NextResponse.json({ error: 'Cannot edit a fully received order' }, { status: 400 });

    // Handle partial receive — user sends receivedItems array with itemId + receivedQuantity
    if (data.receivedItems) {
      for (const ri of data.receivedItems) {
        const itemIdx = order.items.findIndex(i => i._id.toString() === ri.itemId);
        if (itemIdx === -1) continue;
        const item     = order.items[itemIdx];
        const addQty   = ri.receivedQuantity - (item.receivedQuantity || 0);
        if (addQty > 0) {
          const product  = await Product.findById(item.product);
          if (product) {
            const prevStock = product.stock;
            const newStock  = prevStock + addQty;
            await Product.findByIdAndUpdate(item.product, { stock: newStock });
            await StockAdjustment.create({
              product: item.product,
              type: 'increase',
              quantity: addQty,
              previousStock: prevStock,
              newStock,
              reason: `Purchase Order received: ${order.poNumber}`,
              adjustedBy: user.id,
            });
          }
          order.items[itemIdx].receivedQuantity = ri.receivedQuantity;
        }
      }
      // Auto-set status based on quantities
      const allReceived = order.items.every(i => i.receivedQuantity >= i.quantity);
      const anyReceived = order.items.some(i => (i.receivedQuantity || 0) > 0);
      data.status = allReceived ? 'received' : anyReceived ? 'partial' : order.status;
      if (allReceived) data.receivedDate = new Date();
      delete data.receivedItems;
      await order.save();
    }

    const updated = await PurchaseOrder.findByIdAndUpdate(params.id, data, { new: true })
      .populate('supplier', 'name email phone')
      .populate('createdBy', 'name');
    return NextResponse.json(updated);
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function DELETE(req, { params }) {
  try {
    const user = getTokenFromRequest(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    await connectDB();
    const order = await PurchaseOrder.findById(params.id);
    if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (order.status === 'received') return NextResponse.json({ error: 'Cannot delete a received order' }, { status: 400 });
    await PurchaseOrder.findByIdAndDelete(params.id);
    return NextResponse.json({ message: 'Deleted' });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
