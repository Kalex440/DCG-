// Écran de connexion (utilisateur + mot de passe) avant l'accès au site.
// Les identifiants sont vérifiés par leur empreinte SHA-256 (CONFIG.empreinte).
// En plus, si un compte Supabase existe avec <utilisateur>@kalex440.github.io et le même
// mot de passe, la connexion Supabase est ouverte et les progrès sont synchronisés.
import { h } from './dom.js?v=1796793646';
import { CONFIG } from './config.js?v=1796793646';

const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const DEJA_CONNECTE = 'dcg.connecte';

const lireFlag = () => { try { return localStorage.getItem(DEJA_CONNECTE) === '1'; } catch { return false; } };
const ecrireFlag = (v) => { try { v ? localStorage.setItem(DEJA_CONNECTE, '1') : localStorage.removeItem(DEJA_CONNECTE); } catch { /* stockage bloqué */ } };

export const normaliser = (utilisateur) => utilisateur.toLowerCase().replace(/\s+/g, '');
export const versEmail = (utilisateur) => `${normaliser(utilisateur)}@kalex440.github.io`;

async function empreinte(texte) {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(octets)].map((o) => o.toString(16).padStart(2, '0')).join('');
}

// mode : 'connecte' (identifiants déjà validés sur cet appareil) ou 'deconnecte'.
// client / session : Supabase, seulement si disponible et connecté.
export async function initAuth() {
  let client = null, session = null;
  if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
    try {
      const { createClient } = await import(CDN);
      client = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
      session = (await client.auth.getSession()).data.session;
    } catch { client = null; }
  }
  return { mode: lireFlag() ? 'connecte' : 'deconnecte', client, session };
}

export function ecranConnexion(client) {
  const utilisateur = h('input', { id: 'utilisateur', type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true });
  const mdp = h('input', { id: 'mdp', type: 'password', autocomplete: 'current-password', required: true });
  const msg = h('p', { class: 'muted', 'aria-live': 'polite' });
  const bouton = h('button', { class: 'bouton', type: 'submit' }, 'Se connecter');
  return h('form', { class: 'carte connexion', onsubmit: async (e) => {
    e.preventDefault();
    bouton.disabled = true;
    const ok = (await empreinte(`${normaliser(utilisateur.value)}:${mdp.value}`)) === CONFIG.empreinte;
    if (!ok) { bouton.disabled = false; msg.textContent = 'Utilisateur ou mot de passe incorrect.'; return; }
    msg.textContent = 'Connexion…';
    if (client) {
      try { await client.auth.signInWithPassword({ email: versEmail(utilisateur.value), password: mdp.value }); } catch { /* synchronisation indisponible */ }
    }
    ecrireFlag(true);
    location.reload();
  } },
  h('h1', {}, 'Révisions DCG'),
  h('p', { class: 'muted' }, 'Connecte-toi pour accéder à tes révisions.'),
  h('label', { for: 'utilisateur' }, 'Utilisateur'), utilisateur,
  h('label', { for: 'mdp' }, 'Mot de passe'), mdp,
  bouton, msg);
}

export async function deconnecter(client) {
  ecrireFlag(false);
  try { if (client) await client.auth.signOut(); } catch { /* rien */ }
  location.hash = '#/';
  location.reload();
}

// Message clair à partir d'une erreur de connexion Supabase.
export function messageErreurSynchro(err) {
  const m = String(err?.message || err || '');
  if (/invalid login credentials/i.test(m)) return 'Supabase refuse ces identifiants : le compte n\'existe pas encore dans Supabase (Authentication > Users), ou son mot de passe est différent de celui du site.';
  if (/email not confirmed/i.test(m)) return 'Le compte Supabase existe mais n\'est pas confirmé : dans Supabase > Authentication > Users, confirme-le (ou recrée-le avec « Auto Confirm User »).';
  if (/fetch|network/i.test(m)) return 'Supabase est injoignable : vérifie ta connexion internet.';
  return m ? `Connexion à Supabase impossible : ${m}` : 'Connexion à Supabase impossible.';
}

// Petit formulaire pour ouvrir la synchronisation sans se déconnecter du site.
export function formulaireSynchro(client) {
  const utilisateur = h('input', { type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true, 'aria-label': 'Utilisateur' });
  const mdp = h('input', { type: 'password', autocomplete: 'current-password', required: true, 'aria-label': 'Mot de passe' });
  const msg = h('p', { class: 'muted', 'aria-live': 'polite' });
  const bouton = h('button', { class: 'bouton', type: 'submit' }, 'Connecter la synchronisation');
  return h('form', { class: 'carte synchro', onsubmit: async (e) => {
    e.preventDefault();
    if (!client) { msg.textContent = 'Supabase est injoignable : vérifie ta connexion internet.'; return; }
    bouton.disabled = true; msg.textContent = 'Connexion à Supabase…';
    let erreur = null;
    try { ({ error: erreur } = await client.auth.signInWithPassword({ email: versEmail(utilisateur.value), password: mdp.value })); } catch (x) { erreur = x; }
    bouton.disabled = false;
    if (erreur) { msg.textContent = messageErreurSynchro(erreur); return; }
    msg.textContent = 'Synchronisation connectée !';
    location.reload();
  } },
  h('h2', {}, 'Connecter la synchronisation'),
  h('p', { class: 'muted' }, 'Mêmes identifiants que l\'écran de connexion du site.'),
  h('div', { class: 'docs-champs' }, h('label', {}, 'Utilisateur', utilisateur), h('label', {}, 'Mot de passe', mdp)),
  h('div', { class: 'docs-actions' }, bouton), msg);
}
