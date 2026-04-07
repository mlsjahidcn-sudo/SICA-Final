import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

// GET /api/admin/programs - List all programs (admin)
export async function GET(request: NextRequest) {
  try {
    const user = await verifyAuthToken(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabaseClient();
    const { searchParams } = new URL(request.url);
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const universityId = searchParams.get('university_id') || '';
    const degreeType = searchParams.get('degree_level') || searchParams.get('degree_type') || '';
    const status = searchParams.get('status') || '';
    const category = searchParams.get('category') || '';
    const teachingLanguage = searchParams.get('teaching_language') || '';
    const scholarship = searchParams.get('scholarship') || '';
    const featured = searchParams.get('featured') || '';
    
    const offset = (page - 1) * limit;

    // Build query using existing schema
    let query = supabase
      .from('programs')
      .select(`
        id,
        name_en,
        name_cn,
        degree_type,
        discipline,
        major,
        teaching_language,
        duration_months,
        tuition_per_year,
        tuition_currency,
        scholarship_available,
        is_featured,
        is_active,
        view_count,
        description,
        universities (
          id,
          name_en,
          name_cn,
          city,
          province
        )
      `, { count: 'exact' });

    if (search) {
      query = query.or(`name_en.ilike.%${search}%,name_cn.ilike.%${search}%,major.ilike.%${search}%`);
    }

    if (universityId) {
      query = query.eq('university_id', universityId);
    }

    if (degreeType) {
      query = query.eq('degree_type', degreeType);
    }

    if (status) {
      query = query.eq('is_active', status === 'active');
    }

    if (category) {
      query = query.eq('discipline', category);
    }

    if (teachingLanguage) {
      query = query.ilike('teaching_language', `%${teachingLanguage}%`);
    }

    if (scholarship) {
      query = query.eq('scholarship_available', scholarship === 'yes');
    }

    if (featured) {
      query = query.eq('is_featured', featured === 'yes');
    }

    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: programs, error, count } = await query;

    if (error) {
      console.error('Error fetching programs:', error);
      return NextResponse.json({ error: 'Failed to fetch programs' }, { status: 500 });
    }

    // Get stats for overview
    const [totalResult, activeResult, featuredResult, scholarshipResult] = await Promise.all([
      supabase.from('programs').select('id', { count: 'exact', head: true }),
      supabase.from('programs').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('programs').select('id', { count: 'exact', head: true }).eq('is_featured', true),
      supabase.from('programs').select('id', { count: 'exact', head: true }).eq('scholarship_available', true),
    ]);

    const stats = {
      total: totalResult.count || 0,
      active: activeResult.count || 0,
      featured: featuredResult.count || 0,
      withScholarship: scholarshipResult.count || 0,
      archived: (totalResult.count || 0) - (activeResult.count || 0),
    };

    // Transform to match frontend expectations
    const transformedPrograms = (programs || []).map(p => ({
      ...p,
      degree_level: p.degree_type,
      category: p.discipline,
      duration_years: p.duration_months ? Math.round(p.duration_months / 12 * 10) / 10 : null,
      status: p.is_active ? 'active' : 'inactive',
      universities: p.universities
    }));

    return NextResponse.json({
      programs: transformedPrograms,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
      stats,
    });
  } catch (error) {
    console.error('Error in programs GET:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/admin/programs - Create a new program (admin)
export async function POST(request: NextRequest) {
  try {
    const user = await verifyAuthToken(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      university_id,
      name_en,
      name_cn,
      description,
      degree_level,
      degree_type,
      category,
      discipline,
      major,
      sub_category,
      duration_years,
      duration_months,
      start_month,
      teaching_languages,
      teaching_language,
      language_requirement,
      entrance_exam_required,
      tuition_per_year,
      tuition_currency,
      scholarship_available,
      scholarship_types,
      scholarship_details,
      application_fee,
      application_documents,
      application_requirements,
      capacity,
      is_featured,
      tags,
    } = body;

    // Validate required fields
    if (!university_id || !name_en || !(degree_level || degree_type)) {
      return NextResponse.json(
        { error: 'University, program name, and degree type are required' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    // Map to existing schema
    const programData = {
      university_id,
      name_en,
      name_cn: name_cn || null,
      description: description || null,
      degree_type: degree_level || degree_type,
      discipline: category || discipline || null,
      major: sub_category || major || 'General', // Required field, default to 'General'
      teaching_language: Array.isArray(teaching_languages) 
        ? teaching_languages.join(', ') 
        : teaching_language || 'Chinese',
      duration_months: duration_months || (duration_years ? Math.round(duration_years * 12) : null),
      tuition_per_year: tuition_per_year || null,
      tuition_currency: tuition_currency || 'CNY',
      application_fee: application_fee || null,
      scholarship_available: scholarship_available || false,
      scholarship_details: scholarship_details || null,
      entry_requirements: application_requirements || language_requirement || null,
      required_documents: application_documents ? application_documents : null,
      is_featured: is_featured || false,
      is_active: true,
    };

    const { data: program, error } = await supabase
      .from('programs')
      .insert(programData)
      .select(`
        id,
        name_en,
        name_cn,
        degree_type,
        discipline,
        major,
        teaching_language,
        duration_months,
        tuition_per_year,
        tuition_currency,
        scholarship_available,
        is_featured,
        is_active,
        universities (
          id,
          name_en,
          name_cn,
          city,
          province
        )
      `)
      .single();

    if (error) {
      console.error('Error creating program:', error);
      return NextResponse.json({ error: 'Failed to create program' }, { status: 500 });
    }

    return NextResponse.json({ 
      program: {
        ...program,
        degree_level: program.degree_type,
        category: program.discipline,
        status: program.is_active ? 'active' : 'inactive'
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Error in programs POST:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
