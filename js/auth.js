// Connexion obligatoire par e-mail et mot de passe (Supabase Auth).
// Sans configuration Supabase, le site fonctionne en local seul (utile pour les tests).
import { h } from './dom.js';
import { CONFIG } from './config.js';

const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const DEJA_CONNECTE = 'dcg.connecte';
// Supabase identifie par e-mail : un identifiant simple devient <identifiant>@kalex440.github.io.
export const versEmail = (identifiant) => {
  const v = identifiant.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@kalex440.github.io`;
};

const lireFlag = () => { try { return localStorage.getItem(DEJA_CONNECTE) === '1'; } catch { return false; } };
const ecrireFlag = (v) => { try { v ? localStorage.setItem(DEJA_CONNECTE, '1') : localStorage.removeItem(DEJA_CONNECTE); } catch { /* stockage bloqué */ } };

// mode : 'local' (pas de Supabase configuré), 'connecte', 'deconnecte',
// 'horsligne' (bibliothèque injoignable mais déjà connecté sur cet appareil), 'indisponible'.
export async function initAuth() {
  if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey) return { mode: 'local', client: null };
  let client;
  try {
    const { createClient } = await import(CDN);
    client = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
  } catch {
    return { mode: lireFlag() ? 'horsligne' : 'indisponible', client: null };
  }
  const session = (await client.auth.getSession()).data.session;
  ecrireFlag(!!session);
  return { mode: session ? 'connecte' : 'deconnecte', client, session };
}

export function ecranConnexion(client) {
  const email = h('input', { id: 'email', type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true });
  const mdp = h('input', { id: 'mdp', type: 'password', autocomplete: 'current-password', required: true });
  const msg = h('p', { class: 'muted', 'aria-live': 'polite' });
  const bouton = h('button', { class: 'bouton', type: 'submit' }, 'Se connecter');
  return h('form', { class: 'carte connexion', onsubmit: async (e) => {
    e.preventDefault();
    bouton.disabled = true;
    msg.textContent = 'Connexion…';
    const { error } = await client.auth.signInWithPassword({ email: versEmail(email.value), password: mdp.value });
    bouton.disabled = false;
    if (error) { msg.textContent = 'Identifiant ou mot de passe incorrect.'; return; }
    ecrireFlag(true);
    location.reload();
  } },
  h('h1', {}, 'Révisions DCG'),
  h('p', { class: 'muted' }, 'Connecte-toi pour accéder à tes révisions.'),
  h('label', { for: 'email' }, 'Identifiant'), email,
  h('label', { for: 'mdp' }, 'Mot de passe'), mdp,
  bouton, msg);
}

export async function deconnecter(client) {
  ecrireFlag(false);
  if (client) await client.auth.signOut();
  location.hash = '#/';
  location.reload();
}
