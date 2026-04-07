import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const search = searchParams.get('search');
    const province = searchParams.get('province');

    const supabase = getSupabaseClient();
    let query = supabase
      .from('universities')
      .select('id, name_en, name_cn, city, province, logo_url, cover_image_url, type, ranking_national, scholarship_available, tuition_min, tuition_max, tuition_currency, international_student_count, application_deadline, intake_months')
      .order('name_en', { ascending: true });

    if (search) {
      query = query.or(`name_en.ilike.%${search}%,name_cn.ilike.%${search}%`);
    }

    if (province) {
      query = query.eq('province', province);
    }

    if (limit) {
      query = query.limit(limit);
    }

    const { data: universities, error } = await query;

    if (error) {
      console.error('Error fetching universities:', error);
      return NextResponse.json({ error: 'Failed to fetch universities' }, { status: 500 });
    }

    return NextResponse.json({ universities: universities || [] });
  } catch (error) {
    console.error('Error in universities GET:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
