import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';
import SizeChart from '@/models/SizeChart';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid size chart id' }, { status: 400 });
    }

    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (typeof body.title === 'string') update.title = body.title.trim();
    if (typeof body.order === 'number') update.order = body.order;
    if (typeof body.imageUrl === 'string') {
      if (!/^https?:\/\//i.test(body.imageUrl.trim())) {
        return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
      }
      update.imageUrl = body.imageUrl.trim();
    }

    const chart = await SizeChart.findByIdAndUpdate(id, update, { new: true });
    if (!chart) return NextResponse.json({ error: 'Size chart not found' }, { status: 404 });
    return NextResponse.json(chart);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update size chart' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid size chart id' }, { status: 400 });
    }

    const chart = await SizeChart.findByIdAndDelete(id);
    if (!chart) return NextResponse.json({ error: 'Size chart not found' }, { status: 404 });
    return NextResponse.json({ message: 'Size chart deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete size chart' }, { status: 500 });
  }
}
