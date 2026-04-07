import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// Type for university with programs count
type UniversityWithProgramCount = Record<string, unknown> & {
  programs?: { count: number }[];
};

// GET - List all universities (admin view, includes inactive)
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const supabase = getSupabaseClient(token);

    // Verify admin role
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Get user profile to check role
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', authUser.id)
      .single();

    if (profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;
    const search = searchParams.get('search');
    const isActive = searchParams.get('is_active');
    const province = searchParams.get('province');
    const type = searchParams.get('type');
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    // Build query
    let query = supabase
      .from('universities')
      .select('*, programs(count)', { count: 'exact' });

    // Apply sorting
    const validSortFields = ['created_at', 'ranking_national', 'name_en', 'view_count'];
    const validSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc';
    
    // For ranking, we need to handle nulls (put them at the end)
    if (validSortBy === 'ranking_national') {
      query = query.order('ranking_national', { ascending: validSortOrder === 'asc', nullsFirst: false });
    } else {
      query = query.order(validSortBy, { ascending: validSortOrder === 'asc' });
    }
    
    query = query.range(offset, offset + limit - 1);

    if (search) {
      query = query.or(`name_en.ilike.%${search}%,name_cn.ilike.%${search}%`);
    }

    if (isActive !== null && isActive !== '') {
      query = query.eq('is_active', isActive === 'true');
    }

    if (province && province !== 'all') {
      query = query.eq('province', province);
    }

    // Type filter (985/211/Double First-Class) - type is an array
    if (type && type !== 'all') {
      query = query.contains('type', [type]);
    }

    const { data: universities, error, count } = await query;

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    // Get stats
    const { count: totalCount } = await supabase
      .from('universities')
      .select('*', { count: 'exact', head: true });

    const { count: activeCount } = await supabase
      .from('universities')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    const { count: scholarshipCount } = await supabase
      .from('universities')
      .select('*', { count: 'exact', head: true })
      .eq('scholarship_available', true);

    const { count: programsCount } = await supabase
      .from('programs')
      .select('*', { count: 'exact', head: true });

    // Transform universities to include program count
    const transformedUniversities = universities?.map(uni => ({
      ...uni,
      _count: {
        programs: (uni as UniversityWithProgramCount).programs?.[0]?.count || 0
      }
    })) || [];

    return NextResponse.json({
      universities: transformedUniversities,
      total: count,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
      stats: {
        total: totalCount || 0,
        active: activeCount || 0,
        withScholarship: scholarshipCount || 0,
        totalPrograms: programsCount || 0
      }
    });
  } catch (error) {
    console.error('Get universities error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new university
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    const supabase = getSupabaseClient(token);

    // Verify admin role
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Get user profile to check role
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', authUser.id)
      .single();

    if (profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate required fields
    if (!body.name_en || !body.province || !body.city || !body.type) {
      return NextResponse.json(
        { error: 'Missing required fields: name_en, province, city, type' },
        { status: 400 }
      );
    }

    // Create university
    const { data: university, error: createError } = await supabase
      .from('universities')
      .insert({
        name_en: body.name_en,
        name_cn: body.name_cn || null,
        short_name: body.short_name || null,
        logo_url: body.logo_url || null,
        cover_image_url: body.cover_image_url || null,
        province: body.province,
        city: body.city,
        address: body.address || null,
        address_en: body.address_en || null,
        address_cn: body.address_cn || null,
        country: body.country || null,
        website: body.website || null,
        type: body.type,
        category: body.category || null,
        ranking_national: body.ranking_national || null,
        ranking_international: body.ranking_international || null,
        founded_year: body.founded_year || null,
        student_count: body.student_count || null,
        international_student_count: body.international_student_count || null,
        faculty_count: body.faculty_count || null,
        teaching_languages: body.teaching_languages || [],
        scholarship_available: body.scholarship_available || false,
        description: body.description || null,
        description_en: body.description_en || null,
        description_cn: body.description_cn || null,
        facilities: body.facilities || null,
        facilities_en: body.facilities_en || null,
        facilities_cn: body.facilities_cn || null,
        accommodation_info: body.accommodation_info || null,
        accommodation_info_en: body.accommodation_info_en || null,
        accommodation_info_cn: body.accommodation_info_cn || null,
        contact_email: body.contact_email || null,
        contact_phone: body.contact_phone || null,
        latitude: body.latitude || null,
        longitude: body.longitude || null,
        is_active: body.is_active ?? true,
        // New fields
        tuition_min: body.tuition_min || null,
        tuition_max: body.tuition_max || null,
        tuition_currency: body.tuition_currency || null,
        images: body.images || null,
        video_urls: body.video_urls || null,
        meta_title: body.meta_title || null,
        meta_description: body.meta_description || null,
        meta_keywords: body.meta_keywords || null,
        og_image: body.og_image || null,
        slug: body.slug || null,
        application_deadline: body.application_deadline || null,
        intake_months: body.intake_months || null,
        default_tuition_per_year: body.default_tuition_per_year || null,
        default_tuition_currency: body.default_tuition_currency || null,
        use_default_tuition: body.use_default_tuition || false,
        scholarship_percentage: body.scholarship_percentage || null,
        tuition_by_degree: body.tuition_by_degree || null,
        scholarship_by_degree: body.scholarship_by_degree || null,
        tier: body.tier || null,
        acceptance_flexibility: body.acceptance_flexibility || null,
        csca_required: body.csca_required || false,
        has_application_fee: body.has_application_fee || false,
        accommodation_fee: body.accommodation_fee || null,
        accommodation_fee_currency: body.accommodation_fee_currency || null,
      })
      .select()
      .single();

    if (createError) {
      return NextResponse.json(
        { error: createError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ university });
  } catch (error) {
    console.error('Create university error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
