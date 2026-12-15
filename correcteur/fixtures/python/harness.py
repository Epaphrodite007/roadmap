# Harness de l'épreuve somme : importe le module de l'élève depuis /work.
import sys

sys.path.insert(0, '/work')

from somme import somme  # noqa: E402

a, b = int(sys.argv[1]), int(sys.argv[2])
print(somme(a, b))
