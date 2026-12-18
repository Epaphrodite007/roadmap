# Faux : laisse passer ZeroDivisionError, ConfigError ne dérive pas de ValueError,
# les lignes invalides sont ignorées.
class ConfigError(Exception):
    pass


def diviser(a, b):
    return a / b


def convertir_entier(texte):
    return int(texte)


def lire_config(contenu):
    config = {}
    for ligne in contenu.splitlines():
        if '=' in ligne and not ligne.startswith('#'):
            cle, _, valeur = ligne.partition('=')
            config[cle.strip()] = valeur.strip()
    return config
