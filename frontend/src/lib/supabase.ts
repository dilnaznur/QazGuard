import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface JobRecord {
  id: string;
  type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ReportRecord {
  id: string;
  job_id: string;
  report: any;
  created_at: string;
}

// Storage helpers
export async function uploadFile(file: File, bucket: string = 'uploads') {
  const fileExt = file.name.split('.').pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = `${fileName}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file);

  if (error) {
    throw error;
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath);

  return {
    path: filePath,
    url: urlData.publicUrl
  };
}

// Database helpers
export async function saveJob(job: Partial<JobRecord>) {
  const { data, error } = await supabase
    .from('jobs')
    .insert([job])
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getJob(jobId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function saveReport(jobId: string, report: any) {
  const { data, error } = await supabase
    .from('reports')
    .insert([{ job_id: jobId, report }])
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getReport(jobId: string) {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('job_id', jobId)
    .single();

  if (error) {
    throw error;
  }

  return data?.report;
}
