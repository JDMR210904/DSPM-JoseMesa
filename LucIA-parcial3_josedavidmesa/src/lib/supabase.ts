import { createClient } from '@supabase/supabase-js';

// Una sola instancia para toda la app. Solo se usa la clave PÚBLICA.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co',
  import.meta.env.VITE_SUPABASE_KEY || 'placeholder'
);

export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
