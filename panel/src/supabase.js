import { createClient } from '@supabase/supabase-js';

// Bu iki değer herkese açıktır (publishable anahtar); veriyi koruyan şey giriş + RLS kurallarıdır.
export const SUPABASE_URL = 'https://uprebcbzmsogvuglwpku.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_UI4RMdNLR7AjRkrPSYcbIA_rGsHV2vg';
export const BUCKET = 'talep-fotograflari';
export const EMAIL_DOMAIN = '@atolyekayseri.com';

export const sb = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
