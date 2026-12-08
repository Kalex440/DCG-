// Clé unique d'un chapitre toutes UE confondues. L'UE 5 garde ses identifiants d'origine.
export const cle = (ue, id) => (ue === 'ue5' ? id : `${ue}/${id}`);
export const lireCle = (c) => (c.includes('/') ? { ue: c.split('/')[0], id: c.split('/')[1] } : { ue: 'ue5', id: c });
