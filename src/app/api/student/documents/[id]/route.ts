import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

// GET /api/student/documents/[id] - Get document details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const supabase = getSupabaseClient();

    const { data: document, error } = await supabase
      .from('application_documents')
      .select(`
        id,
        document_type,
        status,
        file_url,
        file_name,
        file_size,
        rejection_reason,
        created_at,
        updated_at,
        applications (
          id,
          student_id,
          programs (
            id,
            name_en,
            universities (
              name_en
            )
          )
        )
      `)
      .eq('id', id)
      .single();

    if (error || !document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Verify document belongs to user
    const appData = document.applications as unknown as { student_id: string } | null;
    if (!appData || appData.student_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ document });

  } catch (error) {
    console.error('Error in document GET:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/student/documents/[id] - Delete document
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthToken(request);
    if (!user || user.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const supabase = getSupabaseClient();

    // Get document
    const { data: document } = await supabase
      .from('application_documents')
      .select(`
        id,
        file_url,
        applications (
          student_id
        )
      `)
      .eq('id', id)
      .single();

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Verify document belongs to user
    const appData = document.applications as unknown as { student_id: string } | null;
    if (!appData || appData.student_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete file from storage
    if (document.file_url) {
      const urlParts = document.file_url.split('/');
      const filePath = urlParts.slice(-3).join('/'); // Get user_id/app_id/filename
      
      await supabase
        .storage
        .from('documents')
        .remove([filePath]);
    }

    // Delete document record
    const { error } = await supabase
      .from('application_documents')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting document:', error);
      return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Document deleted' });

  } catch (error) {
    console.error('Error in document DELETE:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
