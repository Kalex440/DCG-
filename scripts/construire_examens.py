# Construit data/<ue>/examen/<id>.json à partir des fichiers de questions (bonne réponse placée au hasard, graine fixe).
import json, random, sys, os, glob
racine = sys.argv[1]
for f in sorted(glob.glob(os.path.join(os.path.dirname(__file__), 'examens', '*.py'))):
    ue, chap = os.path.basename(f)[:-3].split('_')
    ns = {}; exec(open(f).read(), ns); Q = ns['Q']
    assert len(Q) == 70, (f, len(Q))
    chapitre = json.load(open(f'{racine}/data/{ue}/{chap}.json'))
    rng = random.Random(f'{ue}/{chap}')
    questions, vues = [], set()
    for (q, bonne, faux, indice, expl) in Q:
        assert len(faux) == 3 and bonne not in faux and q not in vues, q
        vues.add(q)
        choix = [bonne] + faux
        rng.shuffle(choix)
        questions.append({'q': q, 'choix': choix, 'bonne': choix.index(bonne), 'indice': indice, 'explication': expl})
    os.makedirs(f'{racine}/data/{ue}/examen', exist_ok=True)
    json.dump({'id': chap, 'titre': chapitre['titre'], 'questions': questions}, open(f'{racine}/data/{ue}/examen/{chap}.json', 'w'), ensure_ascii=False, indent=1)
    pos = [x['bonne'] for x in questions]
    print(ue, chap, len(questions), 'positions', [pos.count(i) for i in range(4)])
# Liste des examens disponibles, lue par le site.
dispo = sorted(f"{u}/{os.path.basename(p)[:-5]}" for u in ['ue1', 'ue5', 'ue8', 'ue9'] for p in glob.glob(f'{racine}/data/{u}/examen/*.json'))
json.dump(dispo, open(f'{racine}/data/examens.json', 'w'), ensure_ascii=False)
print('examens.json', dispo)
