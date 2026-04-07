import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

/**
 * GET /api/partner/students/check-email
 * Check if an email is already registered
 * Query params:
 *   - email: The email to check
 *   - excludeUserId: Optional user ID to exclude (for editing existing students)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await verifyAuthToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    const excludeUserId = searchParams.get('excludeUserId');

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ 
        available: false, 
        reason: 'invalid_format',
        message: 'Please enter a valid email address'
      });
    }

    const supabase = getSupabaseClient();

    // Check if user already exists
    let query = supabase
      .from('users')
      .select('id, email, full_name, role')
      .eq('email', email);

    // Exclude specific user ID if provided (for editing existing students)
    if (excludeUserId) {
      query = query.neq('id', excludeUserId);
    }

    const { data: existingUser, error } = await query.maybeSingle();

    if (error) {
      console.error('Error checking email:', error);
      return NextResponse.json({ error: 'Failed to check email' }, { status: 500 });
    }

    if (existingUser) {
      return NextResponse.json({
        available: false,
        reason: 'already_registered',
        message: 'This email is already registered',
        existingUser: {
          id: existingUser.id,
          role: existingUser.role,
          full_name: existingUser.full_name,
        }
      });
    }

    return NextResponse.json({
      available: true,
      message: 'Email is available'
    });
  } catch (error) {
    console.error('Error in check-email:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
