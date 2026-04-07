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

async function importUniversities() {
  const csvFilePath = path.join(process.cwd(), 'universities.csv');
  
  if (!fs.existsSync(csvFilePath)) {
    console.error('CSV file not found:', csvFilePath);
    process.exit(1);
  }

  const supabase = getSupabaseClient();
interface CsvRow {
  id: string;
  name: string;
  name_chinese: string;
  location: string;
  city: string;
  province: string;
  country: string;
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

  console.log(`Found ${results.length} universities in CSV`);

  // Process each university
  let successCount = 0;
  let errorCount = 0;

  for (const row of results) {
    try {
      // Map CSV fields to database fields
      const universityData = {
        id: row.id,
        name_en: row.name,
        name_cn: row.name_chinese,
        address: row.location,
        city: row.city,
        province: row.province,
        country: row.country,
        description: row.description,
        website: row.website_url,
        cover_image_url: row.image_url,
        logo_url: row.logo_url,
        founded_year: parseNumberField(row.established_year),
        type: row.type,
        ranking_national: parseNumberField(row.ranking_national),
        ranking_international: parseNumberField(row.ranking_world),
        is_active: parseBooleanField(row.is_active),
        created_at: row.created_at,
        updated_at: row.updated_at,
        // New CSV fields
        tuition_min: parseNumberField(row.tuition_min),
        tuition_max: parseNumberField(row.tuition_max),
        tuition_currency: row.tuition_currency,
        images: parseJsonField(row.images),
        video_urls: parseJsonField(row.video_urls),
        meta_title: row.meta_title,
        meta_description: row.meta_description,
        meta_keywords: row.meta_keywords ? row.meta_keywords.split(',') : [],
        og_image: row.og_image,
        slug: row.slug,
        application_deadline: row.application_deadline,
        intake_months: parseJsonField(row.intake_months),
        default_tuition_per_year: parseNumberField(row.default_tuition_per_year),
        default_tuition_currency: row.default_tuition_currency,
        use_default_tuition: parseBooleanField(row.use_default_tuition),
        scholarship_percentage: parseNumberField(row.scholarship_percentage),
        tuition_by_degree: parseJsonField(row.tuition_by_degree),
        scholarship_by_degree: parseJsonField(row.scholarship_by_degree),
        tier: row.tier,
        acceptance_flexibility: row.acceptance_flexibility,
        csca_required: parseBooleanField(row.csca_required),
        has_application_fee: parseBooleanField(row.has_application_fee),
      };

      // Check if university already exists
      const { data: existing } = await supabase
        .from('universities')
        .select('id')
        .eq('id', universityData.id)
        .single();

      if (existing) {
        // Update existing university
        const { error } = await supabase
          .from('universities')
          .update(universityData)
          .eq('id', universityData.id);
        
        if (error) {
          console.error(`Error updating university ${universityData.id}:`, error);
          errorCount++;
        } else {
          console.log(`Updated university: ${universityData.name_en}`);
          successCount++;
        }
      } else {
        // Insert new university
        const { error } = await supabase
          .from('universities')
          .insert(universityData);
        
        if (error) {
          console.error(`Error inserting university ${universityData.id}:`, error);
          errorCount++;
        } else {
          console.log(`Inserted university: ${universityData.name_en}`);
          successCount++;
        }
      }
    } catch (error) {
      console.error(`Error processing university ${row.id}:`, error);
      errorCount++;
    }
  }

  console.log('\nImport complete!');
  console.log(`Success: ${successCount}`);
  console.log(`Errors: ${errorCount}`);
}

importUniversities().catch((error) => {
  console.error('Import failed:', error);
  process.exit(1);
});
