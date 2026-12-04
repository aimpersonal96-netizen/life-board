import { createClient } from '@supabase/supabase-js';

/**
 * ค่าสองตัวนี้เป็นค่าสาธารณะโดยออกแบบ (publishable key) เปิดเผยในโค้ดได้
 * ข้อมูลถูกป้องกันด้วยการล็อกอิน + Row Level Security ในฐานข้อมูล (เห็นได้เฉพาะแถวของเจ้าของ)
 */
const URL = 'https://edsyqfahyqvlslbairnq.supabase.co';
const KEY = 'sb_publishable_do0KRT2blPJnRrZWljbH1A_J8UsDeRz';

export const supabase = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
