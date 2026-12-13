// Leaderboard backend (Supabase, EU region). Both values are PUBLIC on purpose: the key is the
// "publishable" (or legacy "anon") key, which can only call the four leaderboard functions in
// supabase/leaderboard.sql. Never put a secret / service_role key here.
// Leave url empty to hide the leaderboard.
export const LEADERBOARD = {
  url: '',
  key: '',
};
