import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { verifyAuthToken } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    const authUser = await verifyAuthToken(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const supabase = getSupabaseClient();
    
    // Get user basic info
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, full_name, phone, avatar_url, created_at')
      .eq('id', authUser.id)
      .single();
    
    if (userError) {
      console.error('Error fetching user:', userError);
      return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
    }
    
    // Get student profile
    const { data: studentProfile } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', authUser.id)
      .maybeSingle();
    
    // Calculate profile completion
    const completionFields = [
      { field: 'passport_number', weight: 10 },
      { field: 'passport_expiry_date', weight: 5 },
      { field: 'nationality', weight: 10 },
      { field: 'date_of_birth', weight: 5 },
      { field: 'gender', weight: 5 },
      { field: 'current_address', weight: 10 },
      { field: 'emergency_contact_name', weight: 10 },
      { field: 'emergency_contact_phone', weight: 10 },
      { field: 'highest_education', weight: 10 },
      { field: 'institution_name', weight: 5 },
      { field: 'graduation_date', weight: 5 },
      { field: 'gpa', weight: 5 },
      { field: 'hsk_level', weight: 5 },
      { field: 'ielts_score', weight: 5 },
    ];
    
    let completionPercentage = 0;
    if (studentProfile) {
      for (const { field, weight } of completionFields) {
        if (studentProfile[field] !== null && studentProfile[field] !== undefined && studentProfile[field] !== '') {
          completionPercentage += weight;
        }
      }
    }
    
    return NextResponse.json({
      user,
      studentProfile: studentProfile || null,
      profileCompletion: completionPercentage,
    });
    
  } catch (error) {
    console.error('Profile API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authUser = await verifyAuthToken(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    console.log('Received PUT request body:', JSON.stringify(body, null, 2));
    
    const {
      full_name,
      phone,
      student_profile
    } = body;
    
    // Extract fields from student_profile if present, otherwise use top-level
    const passport_number = student_profile?.passport_number ?? body.passport_number;
    const passport_expiry_date = student_profile?.passport_expiry_date ?? body.passport_expiry_date;
    const nationality = student_profile?.nationality ?? body.nationality;
    const date_of_birth = student_profile?.date_of_birth ?? body.date_of_birth;
    const gender = student_profile?.gender ?? body.gender;
    const current_address = student_profile?.current_address ?? body.current_address;
    const emergency_contact_name = student_profile?.emergency_contact_name ?? body.emergency_contact_name;
    const emergency_contact_phone = student_profile?.emergency_contact_phone ?? body.emergency_contact_phone;
    const emergency_contact_relationship = student_profile?.emergency_contact_relationship ?? body.emergency_contact_relationship;
    const highest_education = student_profile?.highest_education ?? body.highest_education;
    const institution_name = student_profile?.institution_name ?? body.institution_name;
    const field_of_study = student_profile?.field_of_study ?? body.field_of_study;
    const graduation_date = student_profile?.graduation_date ?? body.graduation_date;
    const gpa = student_profile?.gpa ?? body.gpa;
    const hsk_level = student_profile?.hsk_level ?? body.hsk_level;
    const hsk_score = student_profile?.hsk_score ?? body.hsk_score;
    const ielts_score = student_profile?.ielts_score ?? body.ielts_score;
    const toefl_score = student_profile?.toefl_score ?? body.toefl_score;
    
    console.log('Extracted fields:', {
      full_name,
      phone,
      passport_number,
      passport_expiry_date,
      nationality,
      date_of_birth,
      gender,
      current_address,
      emergency_contact_name,
      emergency_contact_phone,
    });
    
    const supabase = getSupabaseClient();
    
    // Update user basic info
    if (full_name || phone) {
      const { error: userUpdateError } = await supabase
        .from('users')
        .update({
          full_name: full_name || undefined,
          phone: phone || undefined,
          updated_at: new Date().toISOString(),
        })
        .eq('id', authUser.id);
      
      if (userUpdateError) {
        console.error('Error updating user:', userUpdateError);
        return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
      }
    }
    
    // Check if student profile exists
    const { data: existingProfile } = await supabase
      .from('students')
      .select('id')
      .eq('user_id', authUser.id)
      .single();
    
    const studentData = {
      passport_number,
      passport_expiry_date,
      nationality,
      date_of_birth,
      gender,
      current_address,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relationship,
      highest_education,
      institution_name,
      field_of_study,
      graduation_date,
      gpa,
      hsk_level,
      hsk_score,
      ielts_score,
      toefl_score,
      updated_at: new Date().toISOString(),
    };
    
    // Remove undefined values
    Object.keys(studentData).forEach(key => {
      if (studentData[key as keyof typeof studentData] === undefined) {
        delete studentData[key as keyof typeof studentData];
      }
    });
    
    let error;
    
    if (existingProfile) {
      // Update existing profile
      console.log('Updating existing profile for user:', authUser.id);
      console.log('Student data being sent:', JSON.stringify(studentData, null, 2));
      
      const result = await supabase
        .from('students')
        .update(studentData)
        .eq('user_id', authUser.id);
      error = result.error;
      
      if (error) {
        console.error('Supabase update error:', JSON.stringify(error, null, 2));
      } else {
        console.log('Profile updated successfully');
      }
    } else {
      // Create new profile
      console.log('Creating new profile for user:', authUser.id);
      console.log('Student data being sent:', JSON.stringify({ user_id: authUser.id, ...studentData }, null, 2));
      
      const result = await supabase
        .from('students')
        .insert({
          user_id: authUser.id,
          ...studentData,
        });
      error = result.error;
      
      if (error) {
        console.error('Supabase insert error:', JSON.stringify(error, null, 2));
      } else {
        console.log('Profile created successfully');
      }
    }
    
    if (error) {
      console.error('Error updating student profile:', error);
      return NextResponse.json({ error: 'Failed to update profile', details: error }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, message: 'Profile updated successfully' });
    
  } catch (error) {
    console.error('Profile update API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
