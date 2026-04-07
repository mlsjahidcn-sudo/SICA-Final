import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

// GET /api/partner/students/[id] - Get student details for partner
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthToken(request);
    if (!user || user.role !== 'partner') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: studentId } = await params;
    const supabase = getSupabaseClient();

    // Verify this partner has access to this student's applications
    const { data: hasAccess } = await supabase
      .from('applications')
      .select('id')
      .eq('student_id', studentId)
      .eq('partner_id', user.id)
      .limit(1)
      .single();

    if (!hasAccess) {
      return NextResponse.json({ error: 'Student not found or access denied' }, { status: 404 });
    }

    // Get student details
    const { data: student, error: studentError } = await supabase
      .from('users')
      .select(`
        id,
        email,
        full_name,
        phone,
        avatar_url,
        nationality,
        created_at,
        last_sign_in_at
      `)
      .eq('id', studentId)
      .single();

    if (studentError || !student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    // Get student's extended profile from students table
    const { data: studentProfile } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', studentId)
      .single();

    // Get student's applications with this partner
    const { data: applications, error: appsError } = await supabase
      .from('applications')
      .select(`
        id,
        status,
        created_at,
        submitted_at,
        passport_first_name,
        passport_last_name,
        nationality,
        highest_degree,
        gpa,
        programs (
          id,
          name_en,
          name_cn,
          degree_type,
          discipline,
          duration_months,
          tuition_per_year,
          tuition_currency,
          universities (
            id,
            name_en,
            name_cn,
            city,
            province
          )
        )
      `)
      .eq('student_id', studentId)
      .eq('partner_id', user.id)
      .neq('status', 'draft')
      .order('created_at', { ascending: false });

    if (appsError) {
      console.error('Error fetching applications:', appsError);
    }

    // Calculate stats
    const stats = {
      totalApplications: applications?.length || 0,
      accepted: applications?.filter(a => a.status === 'accepted').length || 0,
      rejected: applications?.filter(a => a.status === 'rejected').length || 0,
      pending: applications?.filter(a => ['submitted', 'under_review'].includes(a.status)).length || 0,
    };

    return NextResponse.json({
      student: {
        ...student,
        profile: studentProfile,
        applications: applications || [],
        stats,
      },
    });
  } catch (error) {
    console.error('Error in partner student detail GET:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
