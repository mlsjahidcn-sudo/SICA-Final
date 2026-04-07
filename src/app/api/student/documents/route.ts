import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

// GET /api/student/documents - List student's documents
export async function GET(request: NextRequest) {
  try {
    const user = await verifyAuthToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    
    const status = searchParams.get('status');
    const applicationId = searchParams.get('application_id');

    let query = supabase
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
          programs (
            id,
            name_en,
            universities (
              id,
              name_en
            )
          )
        )
      `)
      .eq('applications.student_id', user.id);

    // Filter by application
    if (applicationId) {
      query = query.eq('application_id', applicationId);
    }

    // Filter by status
    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    query = query.order('created_at', { ascending: false });

    const { data: documents, error } = await query;

    if (error) {
      console.error('Error fetching documents:', error);
      return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 });
    }

    // Calculate stats
    const stats = {
      total: documents?.length || 0,
      verified: documents?.filter((d: { status: string }) => d.status === 'verified').length || 0,
      pending: documents?.filter((d: { status: string }) => d.status === 'pending').length || 0,
      rejected: documents?.filter((d: { status: string }) => d.status === 'rejected').length || 0,
    };

    return NextResponse.json({
      documents: documents || [],
      stats,
    });

  } catch (error) {
    console.error('Error in documents GET:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/student/documents - Upload a document
export async function POST(request: NextRequest) {
  try {
    const user = await verifyAuthToken(request);
    if (!user || user.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const formData = await request.formData();
    const applicationId = formData.get('application_id') as string;
    const documentType = formData.get('document_type') as string;
    const file = formData.get('file') as File;

    if (!applicationId || !documentType || !file) {
      return NextResponse.json(
        { error: 'Application ID, document type, and file are required' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    // Verify application belongs to user
    const { data: application } = await supabase
      .from('applications')
      .select('id')
      .eq('id', applicationId)
      .eq('student_id', user.id)
      .single();

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // Upload file to storage
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${applicationId}/${documentType}_${Date.now()}.${fileExt}`;
    
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('documents')
      .upload(fileName, file);

    if (uploadError) {
      console.error('Error uploading file:', uploadError);
      return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
    }

    // Get public URL
    const { data: urlData } = supabase
      .storage
      .from('documents')
      .getPublicUrl(uploadData.path);

    // Create or update document record
    const { data: document, error } = await supabase
      .from('application_documents')
      .upsert({
        application_id: applicationId,
        document_type: documentType,
        file_url: urlData.publicUrl,
        file_name: file.name,
        file_size: file.size,
        status: 'pending',
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'application_id,document_type',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating document record:', error);
      return NextResponse.json({ error: 'Failed to create document record' }, { status: 500 });
    }

    return NextResponse.json({ document }, { status: 201 });

  } catch (error) {
    console.error('Error in documents POST:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
