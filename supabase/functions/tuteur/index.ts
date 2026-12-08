// Fonction Supabase « tuteur » : relaie les demandes du site vers l'API Google Gemini (offre gratuite).
// La clé API est lue dans le secret GEMINI_API_KEY ; elle n'est jamais envoyée au navigateur.
// Modèle : secret facultatif GEMINI_MODELE (par défaut « gemini-flash-latest », alias du dernier modèle Flash).
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINE = 'https://kalex440.github.io';
const LIMITE_JOUR = 30;
const cors = {
  'Access-Control-Allow-Origin': ORIGINE,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const repondre = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...cors, 'Content-Type': 'application/json' } });

const SYSTEME = `Tu es un tuteur bienveillant qui prépare Kendji au DCG (Diplôme de comptabilité et de gestion, France).
Réponds en français, en tutoyant, avec des phrases simples. Moins de 200 mots.
Appuie-toi sur le contenu du chapitre fourni. N'invente jamais d'article de loi, de date, de chiffre ou de compte du plan comptable :
si tu n'es pas sûr, dis-le. Pas de mise en forme Markdown lourde (pas de titres), des paragraphes courts.`;

function texteChapitre(c: any) {
  const notions = (c?.notions ?? []).map((n: any) => `- ${n.terme} : ${n.definition}`).join('\n');
  return `Chapitre ${c?.id} « ${c?.titre} » (${c?.ue}).\nNotions :\n${notions}\nÀ retenir : ${(c?.aRetenir ?? []).join(' ; ')}`;
}

function prompt(b: any): string | null {
  if (b?.mode === 'explique' && b.question?.q && b.question?.bonneReponse) {
    const q = b.question;
    return `${texteChapitre(b.chapitre)}\n\nQuestion de QCM : ${q.q}\nChoix : ${(q.choix ?? []).join(' | ')}\nBonne réponse : ${q.bonneReponse}\nRéponse choisie par Kendji : ${q.reponseChoisie}\nExplication de la fiche : ${q.explication}\n\nExplique autrement que la fiche : pourquoi la bonne réponse est juste, pourquoi sa réponse est fausse, puis donne un exemple concret ou un moyen de s'en souvenir.`;
  }
  if (b?.mode === 'feynman' && typeof b.texte === 'string' && b.texte.trim().length >= 20 && b.texte.length <= 2000 && b.notion?.terme) {
    return `${texteChapitre(b.chapitre)}\n\nNotion à expliquer : ${b.notion.terme} (définition de référence : ${b.notion.definition})\nExplication de Kendji (méthode Feynman) :\n"""${b.texte}"""\n\nÉvalue son explication. Réponds UNIQUEMENT avec un objet JSON, sans texte autour :\n{"juste": [phrases], "manque": [phrases], "faux": [phrases], "note": entier de 0 à 5, "correction": "explication corrigée en 3 à 5 phrases simples"}`;
  }
  if (b?.mode === 'libre' && typeof b.question === 'string' && b.question.trim().length >= 2 && b.question.length <= 2000) {
    const contexte = b.chapitre ? `${texteChapitre(b.chapitre)}\n\n` : '';
    return `${contexte}Question de Kendji :\n"""${b.question}"""\n\nRéponds à sa question sur le DCG. Si elle n'a rien à voir avec ses révisions, ramène-le gentiment vers le DCG.`;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return repondre({ erreur: 'Méthode non autorisée' }, 405);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return repondre({ erreur: 'Connexion requise' }, 401);

  let corps: any;
  try { corps = await req.json(); } catch { return repondre({ erreur: 'Requête invalide' }, 400); }
  const contenu = prompt(corps);
  if (!contenu) return repondre({ erreur: 'Requête invalide' }, 400);

  const { data: nb, error: errQuota } = await supabase.rpc('incrementer_usage_ia');
  if (errQuota) return repondre({ erreur: 'Quota indisponible' }, 500);
  if (nb > LIMITE_JOUR) return repondre({ erreur: 'Limite quotidienne atteinte' }, 429);

  const cle = Deno.env.get('GEMINI_API_KEY');
  if (!cle) return repondre({ erreur: 'Clé API absente' }, 500);
  const modele = Deno.env.get('GEMINI_MODELE') || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': cle, 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEME }] },
      contents: [{ role: 'user', parts: [{ text: contenu }] }],
      generationConfig: { maxOutputTokens: 2048, ...(corps.mode === 'feynman' ? { responseMimeType: 'application/json' } : {}) },
    }),
  });
  if (r.status === 429) return repondre({ erreur: 'Limite gratuite de Gemini atteinte, réessaie dans une minute' }, 429);
  if (!r.ok) return repondre({ erreur: 'Le tuteur est indisponible' }, 502);
  const parts = (await r.json())?.candidates?.[0]?.content?.parts ?? [];
  const texte: string = parts.filter((p: any) => typeof p.text === 'string' && !p.thought).map((p: any) => p.text).join('');
  if (!texte) return repondre({ erreur: 'Réponse vide' }, 502);

  if (corps.mode !== 'feynman') return repondre({ texte: texte.trim() });
  try {
    return repondre(JSON.parse(texte.slice(texte.indexOf('{'), texte.lastIndexOf('}') + 1)));
  } catch {
    return repondre({ erreur: 'Réponse illisible' }, 502);
  }
});
