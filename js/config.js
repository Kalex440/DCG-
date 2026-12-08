// Configuration publique du site. La clé « anon » Supabase est faite pour être publique :
// les règles d'accès (RLS) protègent les données.
export const CONFIG = {
  supabaseUrl: 'https://bjzghvmhepwynskfbdtf.supabase.co',
  supabaseAnonKey: 'sb_publishable_FkD2PHjBTmV_aRNbkzG5LQ_vD2Kw280',
  // Empreinte SHA-256 de « utilisateur:mot de passe » (pas le mot de passe en clair).
  empreinte: 'b3d2dd5b34680b69d21e3de9c52a16f3ae18dd869cb5490954bfff977420dda0',
  debut: '2026-12-09',
  fin: '2027-02-15',
  ue: ['ue5'],
};
