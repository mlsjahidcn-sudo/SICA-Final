import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

// PATCH /api/student/applications/[id]/autosave - Autosave application draft
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthToken(request);
    if (!user || user.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const supabase = getSupabaseClient();

    // Get student record for the user
    const { data: studentRecord } = await supabase
      .from('students')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!studentRecord) {
      return NextResponse.json({ error: 'Student profile not found' }, { status: 404 });
    }

    // Check if application exists and belongs to user
    const { data: existing } = await supabase
      .from('applications')
      .select('id, status, updated_at')
      .eq('id', id)
      .eq('student_id', studentRecord.id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // Allow autosave for draft and submitted (for editing before review starts)
    if (!['draft', 'submitted'].includes(existing.status)) {
      return NextResponse.json(
        { error: 'Can only autosave draft applications' },
        { status: 400 }
      );
    }

    // Only update allowed fields for autosave
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    // Autosave fields - only text content, not structural changes
    const autosaveFields = [
      'personal_statement',
      'study_plan',
      'intake',
    ];

    for (const field of autosaveFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    const { data: application, error } = await supabase
      .from('applications')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        status,
        intake,
        updated_at,
        personal_statement,
        study_plan
      `)
      .single();

    if (error) {
      console.error('Error autosaving application:', error);
      return NextResponse.json({ error: 'Failed to autosave' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true,
      message: 'Draft autosaved',
      saved_at: application?.updated_at,
      application 
    });

  } catch (error) {
    console.error('Error in application autosave:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
