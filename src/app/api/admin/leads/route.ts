import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAdmin } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    console.log('=== Leads API GET called');
    
    const authHeader = request.headers.get('authorization');
    console.log('Auth header exists:', !!authHeader);
    
    const supabase = getSupabaseClient();
    console.log('Supabase client created');
    
    const adminCheck = await verifyAdmin(request);
    console.log('Admin check result:', adminCheck instanceof NextResponse ? 'Failed' : 'Success');
    
    if (adminCheck instanceof NextResponse) {
      console.log('Returning admin check error:', adminCheck.status);
      return adminCheck;
    }
    
    console.log('Admin verified, fetching leads...');
    
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const source = searchParams.get('source');
    const assignee_id = searchParams.get('assignee_id');
    const search = searchParams.get('search');
    
    let query = supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (type) {
      query = query.eq('type', type);
    }
    
    if (status) {
      query = query.eq('status', status);
    }
    
    if (source) {
      query = query.eq('source', source);
    }
    
    if (assignee_id) {
      query = query.eq('assignee_id', assignee_id);
    }
    
    if (search) {
      query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,organization_name.ilike.%${search}%`);
    }
    
    console.log('Executing query...');
    const { data, error } = await query;
    console.log('Query complete - error:', error?.message || 'none', 'data count:', data?.length);
    
    if (error) {
      console.error('Error fetching leads:', error);
      return NextResponse.json({ error: 'Failed to fetch leads', details: error.message }, { status: 500 });
    }
    
    console.log('Returning', data?.length || 0, 'leads');
    return NextResponse.json(data || []);
  } catch (error) {
    console.error('Leads GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('=== Leads API POST called');
    
    const supabase = getSupabaseClient();
    const adminCheck = await verifyAdmin(request);
    console.log('Admin check result:', adminCheck instanceof NextResponse ? 'Failed' : 'Success');
    
    if (adminCheck instanceof NextResponse) {
      return adminCheck;
    }
    
    const body = await request.json();
    console.log('Received body:', body);
    
    console.log('Inserting lead into database...');
    const { data, error } = await supabase
      .from('leads')
      .insert(body)
      .select()
      .single();
      
    console.log('Insert result - error:', error?.message, 'data:', !!data);
    
    if (error) {
      console.error('Error creating lead:', error);
      return NextResponse.json({ error: 'Failed to create lead', details: error.message }, { status: 500 });
    }
    
    console.log('Lead created successfully:', data?.id);
    return NextResponse.json(data);
  } catch (error) {
    console.error('Leads POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}
