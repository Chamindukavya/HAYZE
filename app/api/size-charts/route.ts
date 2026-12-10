import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import SizeChart from '@/models/SizeChart';

export async function GET() {
  try {
    await dbConnect();
    const charts = await SizeChart.find({}).sort({ order: 1, createdAt: 1 });
    return NextResponse.json(charts);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch size charts' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const body = await req.json();

    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!/^https?:\/\//i.test(imageUrl)) {
      return NextResponse.json({ error: 'A valid image URL is required' }, { status: 400 });
    }

    // New charts go to the end of the list
    const last = await SizeChart.findOne({}).sort({ order: -1 });
    const chart = await SizeChart.create({
      title: typeof body.title === 'string' ? body.title.trim() : '',
      imageUrl,
      order: last ? last.order + 1 : 0,
    });

    return NextResponse.json(chart, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create size chart' }, { status: 500 });
  }
}
