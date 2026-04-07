import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface User {
  id: string;
  email: string;
  role: string;
  full_name?: string;
  partner_id?: string;
  referred_by_partner_id?: string;
}

export async function verifyAuthToken(request: NextRequest): Promise<User | null> {
  try {
    console.log('=== verifyAuthToken called');
    
    const authHeader = request.headers.get('authorization');
    console.log('Auth header:', authHeader ? 'exists' : 'missing');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('Invalid auth header format');
      return null;
    }

    const token = authHeader.replace('Bearer ', '');
    console.log('Token extracted, length:', token.length);
    
    const supabase = getSupabaseClient(token);
    console.log('Supabase client with token created');

    // Verify the token with Supabase
    console.log('Calling supabase.auth.getUser()');
    const { data: { user: authUser }, error } = await supabase.auth.getUser();

    console.log('getUser result - error:', error?.message, 'user:', !!authUser);

    if (error || !authUser) {
      console.log('getUser failed');
      return null;
    }

    console.log('User authenticated, getting/constructing profile for id:', authUser.id);
    
    // Try to get user profile from users table
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, role, full_name, partner_id, referred_by_partner_id')
      .eq('id', authUser.id)
      .maybeSingle();

    console.log('Profile query - error:', profileError?.message, 'profile:', !!profile);

    // If profile exists in users table, use it
    if (profile && !profileError) {
      console.log('Returning database profile with role:', profile.role);
      return profile;
    }

    // Otherwise, construct user from auth metadata (like /api/auth/me does)
    console.log('Constructing user from auth metadata');
    const user: User = {
      id: authUser.id,
      email: authUser.email!,
      role: authUser.user_metadata?.role || 'student',
      full_name: authUser.user_metadata?.full_name || 'User',
      partner_id: authUser.user_metadata?.partner_id,
      referred_by_partner_id: authUser.user_metadata?.referred_by_partner_id,
    };

    console.log('Returning constructed user with role:', user.role);
    return user;
  } catch (error) {
    console.error('Error verifying auth token:', error);
    return null;
  }
}

// Role-based authentication helpers
export function requireAuth(request: NextRequest): Promise<User | NextResponse> {
  return verifyAuthToken(request).then(user => {
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return user;
  });
}

export function requireRole(request: NextRequest, roles: string[]): Promise<User | NextResponse> {
  return verifyAuthToken(request).then(user => {
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!roles.includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return user;
  });
}

export function requireStudent(request: NextRequest): Promise<User | NextResponse> {
  return requireRole(request, ['student']);
}

export function requirePartner(request: NextRequest): Promise<User | NextResponse> {
  return requireRole(request, ['partner']);
}

export function requireAdmin(request: NextRequest): Promise<User | NextResponse> {
  return requireRole(request, ['admin']);
}

// Alias for requireAdmin - verifies user is admin
export const verifyAdmin = requireAdmin;

// Check if user owns a resource
export async function checkOwnership(
  request: NextRequest, 
  resourceType: 'application' | 'document' | 'meeting',
  resourceId: string
): Promise<{ user: User; isOwner: boolean } | NextResponse> {
  const user = await verifyAuthToken(request);
  
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseClient();
  let isOwner = false;

  switch (resourceType) {
    case 'application': {
      const { data } = await supabase
        .from('applications')
        .select('student_id')
        .eq('id', resourceId)
        .single();
      isOwner = data?.student_id === user.id;
      break;
    }
    case 'document': {
      const { data } = await supabase
        .from('application_documents')
        .select('applications(student_id)')
        .eq('id', resourceId)
        .single();
      const appData = data?.applications as unknown as { student_id: string } | null;
      isOwner = appData?.student_id === user.id;
      break;
    }
    case 'meeting': {
      const { data } = await supabase
        .from('meetings')
        .select('student_id')
        .eq('id', resourceId)
        .single();
      isOwner = data?.student_id === user.id;
      break;
    }
  }

  return { user, isOwner };
}
