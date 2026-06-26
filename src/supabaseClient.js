// src/supabaseClient.js
import { createClient } from '@supabase/supabase-js';

// Supabase panelinden aldığın senin projene ait özel bilgiler:
const supabaseUrl = 'https://klpcjmwioilodvqxtvxr.supabase.co';
const supabaseAnonKey = 'sb_publishable_rB4T1jWeFYs032u0xvDP4A_TQrpvA8t';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);