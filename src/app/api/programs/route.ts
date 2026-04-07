import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const university_id = searchParams.get('university_id');
    const search = searchParams.get('search');

    const supabase = getSupabaseClient();
    let query = supabase
      .from('programs')
      .select(`
        id, 
        name_en, 
        name_cn, 
        university_id,
        degree_type,
        discipline,
        universities (
          id,
          name_en,
          name_cn,
          city,
          logo_url
        )
      `)
      .order('name_en', { ascending: true });

    if (university_id) {
      query = query.eq('university_id', university_id);
    }

    if (search) {
      query = query.or(`name_en.ilike.%${search}%,name_cn.ilike.%${search}%`);
    }

    if (limit) {
      query = query.limit(limit);
    }

    const { data: programs, error } = await query;

    if (error) {
      console.error('Error fetching programs:', error);
      return NextResponse.json({ error: 'Failed to fetch programs' }, { status: 500 });
    }

    return NextResponse.json({ programs: programs || [] });
  } catch (error) {
    console.error('Error in programs GET:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
