# Harness de l'épreuve py-classe-compte.
# argv : titulaire [solde initial]. L'entrée standard contient une commande par ligne.
# Une exception est affichée par le nom de son type, rien d'autre.
import sys

sys.path.insert(0, '/work')

from compte import Compte  # noqa: E402


def executer(compte, ligne):
    cmd, *args = ligne.split()
    if cmd == 'deposer':
        compte.deposer(int(args[0]))
    elif cmd == 'retirer':
        compte.retirer(int(args[0]))
    elif cmd == 'solde':
        print(compte.solde)
    elif cmd == 'afficher':
        print(compte)
    elif cmd == 'titulaire':
        print(compte.titulaire)
    elif cmd == 'affecter':
        compte.solde = int(args[0])
    else:
        sys.exit(2)


def main(argv):
    try:
        compte = Compte(*([argv[0]] + [int(a) for a in argv[1:]]))
    except Exception as e:  # noqa: BLE001
        print(type(e).__name__)
        return
    for ligne in sys.stdin.read().splitlines():
        if ligne.strip() == '':
            continue
        try:
            executer(compte, ligne)
        except Exception as e:  # noqa: BLE001
            print(type(e).__name__)


main(sys.argv[1:])
