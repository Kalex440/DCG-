// Connexion Supabase par lien magique. Sans configuration, le site fonctionne en local seul.
import { h } from './dom.js';
import { CONFIG } from './config.js';

export async function initAuth() {
  let client = null, session = null;
  if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
    try {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      client = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
      session = (await client.auth.getSession()).data.session;
    } catch { client = null; }
  }
  return {
    client: session ? client : null,
    carte() {
      if (!client) return h('p', { class: 'muted' }, 'Progrès enregistrés sur cet appareil.');
      if (session) return h('p', { class: 'muted' }, `Connecté : ${session.user.email} · progrès synchronisés.`);
      const champ = h('input', { type: 'email', placeholder: 'ton e-mail', required: true, autocomplete: 'email', style: 'width:100%;padding:12px;border-radius:10px;border:1px solid #cbd5e1;font-size:1rem;margin:8px 0' });
      const msg = h('p', { class: 'muted' });
      return h('form', { class: 'carte', onsubmit: async (e) => {
        e.preventDefault();
        const { error } = await client.auth.signInWithOtp({ email: champ.value, options: { emailRedirectTo: location.origin + location.pathname } });
        msg.textContent = error ? `Erreur : ${error.message}` : 'Lien envoyé : ouvre ton e-mail sur cet appareil.';
      } }, h('h2', {}, 'Synchroniser mes progrès'), h('p', { class: 'muted' }, 'Connecte-toi une fois par appareil pour retrouver tes scores partout.'), champ, h('button', { class: 'bouton', type: 'submit' }, 'Recevoir le lien'), msg);
    },
  };
}
