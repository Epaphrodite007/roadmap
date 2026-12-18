def somme_carres(nombres):
    return sum(n * n for n in nombres)


def compter_mots(texte):
    comptes = {}
    for mot in texte.lower().split():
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
    meilleur = mots[0]
    for mot in mots[1:]:
        if len(mot) > len(meilleur):
            meilleur = mot
    return meilleur
