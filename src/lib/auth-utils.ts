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
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.replace('Bearer ', '');
    const supabase = getSupabaseClient(token);

    // Verify the token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    // Get user profile from users table
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, email, role, full_name, partner_id, referred_by_partner_id')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return null;
    }

    return profile;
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
