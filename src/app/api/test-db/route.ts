import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Test 1: Check if supabase client is initialized
    console.log('Testing Supabase connection...')
    
    // Test 2: Try to get services
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('*')
    
    if (servicesError) {
      console.error('Services error:', servicesError)
      return NextResponse.json({ 
        error: servicesError.message,
        details: servicesError
      }, { status: 500 })
    }
    
    // Test 3: Try to count items
    const { count: itemsCount, error: countError } = await supabase
      .from('items')
      .select('*', { count: 'exact', head: true })
    
    // Return everything for debugging
    return NextResponse.json({
      success: true,
      services: services || [],
      servicesCount: services?.length || 0,
      itemsCount: itemsCount || 0,
      hasError: false,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Set' : 'Missing',
    })
    
  } catch (error: any) {
    console.error('Unexpected error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack
    }, { status: 500 })
  }
}