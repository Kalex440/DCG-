// Mode clair / sombre : choix gardé dans le navigateur, sinon réglage de l'appareil.
const CLE = 'dcg.theme';

export function themeInitial(enregistre, prefereSombre) {
  if (enregistre === 'sombre' || enregistre === 'clair') return enregistre;
  return prefereSombre ? 'sombre' : 'clair';
}

export const autreTheme = (t) => (t === 'sombre' ? 'clair' : 'sombre');

function lire() { try { return localStorage.getItem(CLE); } catch { return null; } }

export function appliquer(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'sombre' ? '#0b1020' : '#101d42');
}

// Bouton à placer en haut à droite.
export function boutonTheme(h) {
  let theme = themeInitial(lire(), matchMedia('(prefers-color-scheme: dark)').matches);
  appliquer(theme);
  const b = h('button', { class: 'theme', type: 'button' });
  const maj = () => {
    b.textContent = theme === 'sombre' ? '☀️' : '🌙';
    b.setAttribute('aria-label', theme === 'sombre' ? 'Passer en mode clair' : 'Passer en mode sombre');
    b.title = b.getAttribute('aria-label');
  };
  b.addEventListener('click', () => {
    theme = autreTheme(theme);
    try { localStorage.setItem(CLE, theme); } catch { /* navigation privée */ }
    appliquer(theme); maj();
  });
  maj();
  return b;
}
