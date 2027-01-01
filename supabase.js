const SUPABASE_URL = "https://pwrohztagqvcgrjrvsgv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_MVuoe1cB976QtEMGc-AG4A_pyi3A8ph";

const { createClient } = window.supabase;

window.supabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);