import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ohzuoezpsdkoxffpamsq.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oenVvZXpwc2Rrb3hmZnBhbXNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzExNDcyMTksImV4cCI6MjA4NjcyMzIxOX0.LluIzu5hKzMoHED8gLPaDrir9IMrC-TVR7KI-O1oyRA'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)