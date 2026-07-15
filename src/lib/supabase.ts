import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);

export type LeadStatus = "Hot" | "Warm" | "Cold";

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  property_type: string | null;
  budget_range: string | null;
  preferred_location: string | null;
  requirements: string | null;
  urgency: string | null;
  score: number | null;
  status: LeadStatus | null;
  ai_summary: string | null;
  assigned_agent: string | null;
  created_at: string;
}
