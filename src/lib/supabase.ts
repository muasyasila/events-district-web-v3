import { createClient } from '@supabase/supabase-js'

// Validate environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Throw helpful errors if variables are missing
if (!supabaseUrl) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL environment variable.\n' +
    'Please check your .env.local file and ensure it contains:\n' +
    'NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co'
  )
}

if (!supabaseAnonKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable.\n' +
    'Please check your .env.local file and ensure it contains:\n' +
    'NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here'
  )
}

// Optional: Validate URL format
try {
  new URL(supabaseUrl)
} catch {
  throw new Error(
    `Invalid NEXT_PUBLIC_SUPABASE_URL: "${supabaseUrl}"\n` +
    'Please ensure it is a valid URL (e.g., https://your-project.supabase.co)'
  )
}

// Optional: Validate anon key format (starts with eyJ)
if (!supabaseAnonKey.startsWith('eyJ')) {
  console.warn(
    'Warning: NEXT_PUBLIC_SUPABASE_ANON_KEY does not appear to be in correct format.\n' +
    'It should start with "eyJ". Please verify your environment variables.'
  )
}

// Create and export Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false, // Since you're not using user accounts
    autoRefreshToken: false,
  },
})

// Optional: Helper function to check connection
export async function checkSupabaseConnection() {
  try {
    const { data, error } = await supabase
      .from('services')
      .select('id')
      .limit(1)
    
    if (error) {
      console.error('Supabase connection error:', error.message)
      return false
    }
    return true
  } catch (error) {
    console.error('Supabase connection failed:', error)
    return false
  }
}