import { getRequiredSession } from "@/lib/auth";
import { NextRequest, NextResponse } from 'next/server';
import { connect } from "@/database/mongo.config";
import { Contact } from '@/models/Contact';

export const dynamic = "force-dynamic";

export const fetchCache = 'force-no-store';
export const revalidate = 60;

export async function GET(request: NextRequest) {
  try {
    await connect();
    const session = await getRequiredSession();
    if (!session || session.user?.role !== 'Admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const messages = await Contact.find({}).sort({ createdAt: -1 });
    return NextResponse.json(messages, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Failed to fetch messages:', error);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}
