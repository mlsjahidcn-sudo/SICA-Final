import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { HeaderUtils } from 'coze-coding-dev-sdk';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log('=== University Detail API called for ID:', id);
    
    // Extract headers for forwarding
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    
    // Initialize Supabase client
    const client = getSupabaseClient();
    console.log('Supabase client created');

    // Fetch university
    console.log('Querying university with ID:', id);
    
    // First, check if university exists at all
    const { data: allData, error: allError } = await client
      .from('universities')
      .select('id, name_en, is_active')
      .eq('id', id)
      .maybeSingle();

    console.log('Query without is_active filter - data:', allData, 'error:', allError);

    // If university doesn't exist at all, return 404
    if (allError || !allData) {
      console.log('University not found in database');
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    // If university exists but is not active, return the data anyway (for now)
    // You can change this behavior if you want to hide inactive universities
    console.log('University found, is_active:', allData.is_active);

    // Now query full data
    const { data, error } = await client
      .from('universities')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    console.log('Query result - data:', !!data, 'error:', error);

    if (error) {
      console.error('Error fetching university:', error);
      return NextResponse.json(
        { error: 'University not found', details: error.message },
        { status: 404 }
      );
    }

    console.log('Returning university:', data?.name_en);
    return NextResponse.json({ university: data });
  } catch (error) {
    console.error('Error in university detail API:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}
