import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { getSupabaseClient } from '../src/storage/database/supabase-client';

// Function to parse JSON strings from CSV (handle escaped quotes)
function parseJsonField(value: string): unknown {
  if (!value || value === '[]' || value === '{}') {
    return [];
  }
  try {
    // Fix escaped quotes: "" → "
    const cleaned = value.replace(/""/g, '"');
    return JSON.parse(cleaned);
  } catch (e) {
    console.warn(`Failed to parse JSON: ${value}`, e);
    return [];
  }
}

// Function to parse boolean fields
function parseBooleanField(value: string): boolean {
  if (typeof value === 'boolean') return value;
  return value === 'true' || value === '1';
}

// Function to parse number fields
function parseNumberField(value: string): number | null {
  if (!value || value === '') return null;
  const num = parseFloat(value);
  return isNaN(num) ? null : num;
}

// Map degree_level to degree_type
function mapDegreeType(degreeLevel: string): string {
  const lower = degreeLevel?.toLowerCase() || '';
  if (lower.includes('bachelor') || lower === '本科') return 'bachelor';
  if (lower.includes('master') || lower === '硕士') return 'master';
  if (lower.includes('phd') || lower.includes('doctor') || lower === '博士') return 'phd';
  if (lower.includes('foundation') || lower === '预科') return 'foundation';
  if (lower.includes('language') || lower === '中文') return 'language';
  if (lower.includes('diploma')) return 'diploma';
  if (lower.includes('short')) return 'short_term';
  return 'bachelor'; // default
}

async function importPrograms() {
  const csvFilePath = path.join(process.cwd(), 'programs.csv');
  
  if (!fs.existsSync(csvFilePath)) {
    console.error('CSV file not found:', csvFilePath);
    process.exit(1);
  }

  const supabase = getSupabaseClient();
interface CsvRow {
  id: string;
  university_id: string;
  name: string;
  name_chinese: string;
  degree_level: string;
  field_of_study: string;
  language: string;
  duration_years: string;
  tuition_per_year: string;
  tuition_currency: string;
  eligibility: string;
  scholarship_info: string;
  description: string;
  intake_months: string;
  slug: string;
  risk_level: string;
  created_at: string;
  updated_at: string;
  [key: string]: string;
}

  const results: CsvRow[] = [];

  console.log('Reading CSV file...');
  
  // Read CSV
  await new Promise<void>((resolve, reject) => {
    fs.createReadStream(csvFilePath)
      .pipe(csv({ separator: ';' }))
      .on('data', (data) => results.push(data))
      .on('end', resolve)
      .on('error', reject);
  });

  console.log(`Found ${results.length} programs in CSV`);

  // Process each program
  let successCount = 0;
  let errorCount = 0;

  for (const row of results) {
    try {
      // Calculate duration in months from years
      const durationYears = parseNumberField(row.duration_years);
      const durationMonths = durationYears ? Math.round(durationYears * 12) : null;

      // Map CSV fields to database fields
      const programData = {
        id: row.id,
        university_id: row.university_id,
        name_en: row.name,
        name_cn: row.name_chinese,
        degree_type: mapDegreeType(row.degree_level),
        discipline: row.field_of_study,
        major: row.name, // use name as major if not specified
        teaching_language: row.language || 'English',
        duration_months: durationMonths,
        duration_description: row.duration_years ? `${row.duration_years} years` : undefined,
        tuition_per_year: parseNumberField(row.tuition_per_year),
        tuition_currency: row.tuition_currency || 'CNY',
        entry_requirements: row.eligibility,
        scholarship_details: row.scholarship_info,
        description: row.description,
        intake_months: parseJsonField(row.intake_months),
        slug: row.slug,
        risk_level: row.risk_level,
        created_at: row.created_at,
        updated_at: row.updated_at,
        is_active: true,
      };

      // Check if program already exists
      const { data: existing } = await supabase
        .from('programs')
        .select('id')
        .eq('id', programData.id)
        .single();

      if (existing) {
        // Update existing program
        const { error } = await supabase
          .from('programs')
          .update(programData)
          .eq('id', programData.id);
        
        if (error) {
          console.error(`Error updating program ${programData.id}:`, error);
          errorCount++;
        } else {
          console.log(`Updated program: ${programData.name_en}`);
          successCount++;
        }
      } else {
        // Insert new program
        const { error } = await supabase
          .from('programs')
          .insert(programData);
        
        if (error) {
          console.error(`Error inserting program ${programData.id}:`, error);
          errorCount++;
        } else {
          console.log(`Inserted program: ${programData.name_en}`);
          successCount++;
        }
      }
    } catch (error) {
      console.error(`Error processing program ${row.id}:`, error);
      errorCount++;
    }
  }

  console.log('\nImport complete!');
  console.log(`Success: ${successCount}`);
  console.log(`Errors: ${errorCount}`);
}

importPrograms().catch((error) => {
  console.error('Import failed:', error);
  process.exit(1);
});
