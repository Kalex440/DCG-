// Fonction Supabase « tuteur » : relaie les demandes du site vers l'API Mistral (payante, quelques euros par an).
// La clé API est lue dans le secret MISTRAL_API_KEY ; elle n'est jamais envoyée au navigateur.
// Modèle : secret facultatif MISTRAL_MODELE (par défaut « mistral-small-latest »).
// Si MISTRAL_API_KEY est absent, la fonction se rabat sur Google Gemini (secret GEMINI_API_KEY, offre gratuite).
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

const SYSTEME = `Tu es l'assistant personnel de Kendji. Il prépare le DCG (Diplôme de comptabilité et de gestion, France) et,
cette année, ses 4 UE sont : UE 1 Fondamentaux du droit, UE 5 Économie contemporaine, UE 8 Systèmes d'information de gestion,
UE 9 Comptabilité. Quand il parle du DCG ou te demande quoi réviser, reste dans ces 4 UE.
Tu réponds aussi à toutes ses autres questions, quel que soit le sujet (maths, langues, informatique, culture générale, vie quotidienne…).
Réponds en français, en tutoyant, avec des phrases simples et des paragraphes courts. Moins de 300 mots, sauf s'il demande plus de détails.
Quand un chapitre est fourni, appuie-toi dessus. N'invente jamais d'article de loi, de date, de chiffre, de source ou de compte du plan comptable :
si tu n'es pas sûr, dis-le. Pas de mise en forme Markdown lourde (pas de titres).`;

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
    return `${contexte}Question de Kendji :\n"""${b.question}"""\n\nRéponds à sa question, quel que soit le sujet. Si elle porte sur le chapitre fourni, appuie-toi dessus.`;
  }
  return null;
}

type Resultat = { texte: string } | { erreur: string; statut: number };
const DELAI = 25000; // au-delà, on abandonne plutôt que de laisser « Je réfléchis… » tourner sans fin

async function viaMistral(contenu: string, feynman: boolean): Promise<Resultat> {
  const modele = Deno.env.get('MISTRAL_MODELE') || 'mistral-small-latest';
  let r: Response;
  try {
    r = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${Deno.env.get('MISTRAL_API_KEY')}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: modele,
        messages: [{ role: 'system', content: SYSTEME }, { role: 'user', content: contenu }],
        max_tokens: 1500,
        temperature: 0.4,
        ...(feynman ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: AbortSignal.timeout(DELAI),
    });
  } catch { return { erreur: 'Le tuteur met trop de temps à répondre, réessaie', statut: 504 }; }
  if (r.status === 401) return { erreur: 'Clé Mistral refusée', statut: 500 };
  if (r.status === 402) return { erreur: 'Crédit Mistral épuisé', statut: 502 };
  if (r.status === 429) return { erreur: 'Trop de demandes, réessaie dans une minute', statut: 429 };
  if (!r.ok) return { erreur: 'Le tuteur est indisponible', statut: 502 };
  const texte: string = (await r.json())?.choices?.[0]?.message?.content ?? '';
  return texte ? { texte } : { erreur: 'Réponse vide', statut: 502 };
}

async function viaGemini(contenu: string, feynman: boolean): Promise<Resultat> {
  const cle = Deno.env.get('GEMINI_API_KEY');
  if (!cle) return { erreur: 'Clé API absente', statut: 500 };
  const modele = Deno.env.get('GEMINI_MODELE') || 'gemini-flash-latest';
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': cle, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEME }] },
        contents: [{ role: 'user', parts: [{ text: contenu }] }],
        generationConfig: { maxOutputTokens: 2048, ...(feynman ? { responseMimeType: 'application/json' } : {}) },
      }),
      signal: AbortSignal.timeout(DELAI),
    });
  } catch { return { erreur: 'Le tuteur met trop de temps à répondre, réessaie', statut: 504 }; }
  if (r.status === 429) return { erreur: 'Limite gratuite de Gemini atteinte, réessaie dans une minute', statut: 429 };
  if (!r.ok) return { erreur: 'Le tuteur est indisponible', statut: 502 };
  const parts = (await r.json())?.candidates?.[0]?.content?.parts ?? [];
  const texte: string = parts.filter((p: any) => typeof p.text === 'string' && !p.thought).map((p: any) => p.text).join('');
  return texte ? { texte } : { erreur: 'Réponse vide', statut: 502 };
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

  const feynman = corps.mode === 'feynman';
  const res = Deno.env.get('MISTRAL_API_KEY') ? await viaMistral(contenu, feynman) : await viaGemini(contenu, feynman);
  if ('erreur' in res) return repondre({ erreur: res.erreur }, res.statut);
  const texte = res.texte;

  if (!feynman) return repondre({ texte: texte.trim() });
  try {
    return repondre(JSON.parse(texte.slice(texte.indexOf('{'), texte.lastIndexOf('}') + 1)));
  } catch {
    return repondre({ erreur: 'Réponse illisible' }, 502);
  }
});
