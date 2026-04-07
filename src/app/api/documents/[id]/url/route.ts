import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { S3Storage } from 'coze-coding-dev-sdk';
import { verifyAuthToken } from '@/lib/auth-utils';

// Initialize S3 Storage
const storage = new S3Storage({
  endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
  accessKey: '',
  secretKey: '',
  bucketName: process.env.COZE_BUCKET_NAME,
  region: 'cn-beijing',
});

// GET - Get presigned URL for a document
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await verifyAuthToken(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const supabase = getSupabaseClient();

    // Get document with application info
    const { data: doc, error: docError } = await supabase
      .from('application_documents')
      .select(`
        id,
        file_key,
        file_name,
        content_type,
        applications!inner(student_id, partner_id)
      `)
      .eq('id', id)
      .single();

    if (docError || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Verify access - user must own the application or be admin/partner
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const application = doc.applications as any;
    const isOwner = application.student_id === authUser.id;
    const isAdmin = authUser.role === 'admin';
    const isPartner = authUser.role === 'partner' && application.partner_id === authUser.id;

    if (!isOwner && !isAdmin && !isPartner) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Generate presigned URL
    let url = null;
    if (doc.file_key) {
      url = await storage.generatePresignedUrl({
        key: doc.file_key,
        expireTime: 3600, // 1 hour
      });
    }

    if (!url) {
      return NextResponse.json({ error: 'File not available' }, { status: 404 });
    }

    return NextResponse.json({ 
      url,
      file_name: doc.file_name,
      content_type: doc.content_type
    });
  } catch (error) {
    console.error('Error generating URL:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
