import { API_MODE } from '../config';
import { localApi } from './localApi';
import { supabaseApi } from './supabaseApi';

export const api = API_MODE === 'supabase' ? supabaseApi : localApi;
