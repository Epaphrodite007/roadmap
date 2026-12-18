class ConfigError(ValueError):
    """Ligne de configuration invalide."""


def diviser(a, b):
    if b == 0:
        raise ValueError('diviseur nul')
    return a / b


def convertir_entier(texte):
    try:
        return int(texte)
    except ValueError:
        raise ValueError(f'entier invalide: {texte}') from None


def lire_config(contenu):
    config = {}
    for numero, ligne in enumerate(contenu.splitlines(), start=1):
        ligne = ligne.strip()
        if ligne == '' or ligne.startswith('#'):
            continue
        cle, separateur, valeur = ligne.partition('=')
        cle = cle.strip()
        if separateur == '' or cle == '':
            raise ConfigError(f'ligne {numero} invalide')
        config[cle] = valeur.strip()
    return config
