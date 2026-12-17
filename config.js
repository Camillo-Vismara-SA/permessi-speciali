// Configurazione Supabase del portale "Permessi speciali eccezionali"
// Camillo Vismara SA.
//
// Come collegare il portale (una volta sola):
//   1. Crea il progetto Supabase dedicato a questo portale.
//   2. In Supabase vai in Project Settings → API (o Data API).
//   3. Copia qui sotto:
//        SUPABASE_URL       = "Project URL" del progetto
//        SUPABASE_ANON_KEY  = chiave "publishable" (o "anon public")
//   4. Controlla che SITE_URL sia l'indirizzo pubblico del portale:
//      serve per i link di invito e di recupero password via email
//      (va aggiunto anche in Supabase → Authentication → URL Configuration).
//
// La chiave publishable/anon è pubblica per design: la sicurezza vera è
// data dalle policy RLS nel database e dai ruoli (admin / viewer).
//
// ⚠️ NON inserire MAI qui la chiave "secret" o "service_role": quella
// bypassa tutta la sicurezza e deve restare segreta, fuori dal frontend
// (solo nelle Edge Function lato server).
window.APP_CONFIG = {
  SUPABASE_URL: "https://gyvxgfpcnzztjjpqrfnf.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_01tjpUsAvmbRXO4yclQQbw_pS_KEtI_",
  SITE_URL: "https://camillo-vismara-sa.github.io/permessi-speciali/",
};
