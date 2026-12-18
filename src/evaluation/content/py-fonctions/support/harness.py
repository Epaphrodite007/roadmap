# Harness de l'épreuve py-fonctions : appelle une fonction du module fonctions selon argv[1].
import json
import sys

sys.path.insert(0, '/work')

import fonctions  # noqa: E402


def main(argv):
    cmd, args = argv[0], argv[1:]
    if cmd == 'somme_carres':
        print(fonctions.somme_carres([int(a) for a in args]))
    elif cmd == 'compter_mots':
        print(json.dumps(fonctions.compter_mots(args[0]), sort_keys=True, ensure_ascii=False))
    elif cmd == 'grouper':
        print(json.dumps(fonctions.grouper_par_longueur(args), sort_keys=True, ensure_ascii=False))
    elif cmd == 'plus_long':
        print(fonctions.plus_long(args))
    else:
        sys.exit(2)


main(sys.argv[1:])
