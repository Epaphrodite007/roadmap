# Harness de l'épreuve py-exceptions : appelle une fonction du module calcul selon argv[1].
# Une exception levée est affichée « Type: message » ; le type compte dans la correction.
import json
import sys

sys.path.insert(0, '/work')

import calcul  # noqa: E402


def executer(cmd, args):
    if cmd == 'diviser':
        print(calcul.diviser(int(args[0]), int(args[1])))
    elif cmd == 'entier':
        print(calcul.convertir_entier(args[0]))
    elif cmd == 'config':
        print(json.dumps(calcul.lire_config(sys.stdin.read()), sort_keys=True, ensure_ascii=False))
    elif cmd == 'hierarchie':
        print(issubclass(calcul.ConfigError, ValueError))
    else:
        sys.exit(2)


try:
    executer(sys.argv[1], sys.argv[2:])
except Exception as e:  # noqa: BLE001
    print(f'{type(e).__name__}: {e}')
