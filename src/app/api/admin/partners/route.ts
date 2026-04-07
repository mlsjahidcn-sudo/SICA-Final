import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAdmin } from '@/lib/auth-utils';

// GET /api/admin/partners - Get all partners for admin
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const adminCheck = await verifyAdmin(request);
    if (adminCheck instanceof NextResponse) {
      return adminCheck;
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    let query = supabase
      .from('partners')
      .select('*', { count: 'exact' })
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    if (type && type !== 'all') {
      query = query.eq('partner_type', type);
    }

    if (search) {
      const searchTerm = `%${search}%`;
      query = query.or(`name_en.ilike.${searchTerm},name_cn.ilike.${searchTerm}`);
    }

    query = query.range(offset, offset + limit - 1);

    const { data: partners, error, count } = await query;

    if (error) {
      console.error('Error fetching partners:', error);
      return NextResponse.json({ error: 'Failed to fetch partners' }, { status: 500 });
    }

    // Get stats
    const { data: stats } = await supabase
      .from('partners')
      .select('status, partner_type');

    const statusCounts = (stats || []).reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const typeCounts = (stats || []).reduce((acc, p) => {
      acc[p.partner_type] = (acc[p.partner_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return NextResponse.json({
      partners: partners || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
      stats: {
        total: stats?.length || 0,
        active: statusCounts['active'] || 0,
        inactive: statusCounts['inactive'] || 0,
        pending: statusCounts['pending'] || 0,
        byType: typeCounts,
      },
    });
  } catch (error) {
    console.error('Error in admin partners API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/admin/partners - Create a new partner
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    const adminCheck = await verifyAdmin(request);
    if (adminCheck instanceof NextResponse) {
      return adminCheck;
    }

    const body = await request.json();
    const {
      name_en,
      name_cn,
      logo_url,
      logo_alt,
      partner_type,
      category,
      website_url,
      description_en,
      description_cn,
      country,
      country_code,
      city,
      partnership_level,
      partnership_since,
      students_referred,
      success_rate,
      is_featured,
      display_order,
      status,
      contact_name,
      contact_email,
      contact_phone,
      linkedin_url,
      facebook_url,
      twitter_url,
      wechat_id,
    } = body;

    if (!name_en || !partner_type) {
      return NextResponse.json(
        { error: 'Name (English) and partner type are required' },
        { status: 400 }
      );
    }

    const { data: partner, error } = await supabase
      .from('partners')
      .insert({
        name_en,
        name_cn,
        logo_url,
        logo_alt,
        partner_type,
        category,
        website_url,
        description_en,
        description_cn,
        country,
        country_code,
        city,
        partnership_level,
        partnership_since,
        students_referred,
        success_rate,
        is_featured,
        display_order,
        status,
        contact_name,
        contact_email,
        contact_phone,
        linkedin_url,
        facebook_url,
        twitter_url,
        wechat_id,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating partner:', error);
      return NextResponse.json({ error: 'Failed to create partner' }, { status: 500 });
    }

    return NextResponse.json({ partner });
  } catch (error) {
    console.error('Error in create partner API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
