import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://qeeaptyhcqfaqdecsuqc.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlZWFwdHloY3FmYXFkZWNzdXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMTQxNzgsImV4cCI6MjA3MDY5MDE3OH0.j4SBjerO0y0RHVj2iR5LXS1r7MCqfc-jnvRmKzMtDPU";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
