# Faux : somme les nombres au lieu de leurs carrés, oublie la casse, garde le dernier ex æquo.
def somme_carres(nombres):
    return sum(nombres)


def compter_mots(texte):
    comptes = {}
    for mot in texte.split():
        comptes[mot] = comptes.get(mot, 0) + 1
    return comptes


def grouper_par_longueur(mots):
    groupes = {}
    for mot in mots:
        groupes.setdefault(len(mot), []).append(mot)
    return groupes


def plus_long(mots):
    if not mots:
        return None
    return max(mots, key=len) if len(set(map(len, mots))) == len(mots) else mots[-1]
