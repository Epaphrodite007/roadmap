# Exécuteur SQL fixe, lancé dans la sandbox pour chaque test.
# Entrée (stdin) : JSON {schemaSql, setupSql, userSql, checkQuery}.
# Sortie (stdout) : JSON {columns, rows} ou {error, phase}.
# phase : 'schema' ou 'setup' (faute de l'épreuve), 'user' ou 'check'.
import json
import math
import sqlite3
import sys


def valeur(v):
    # Les BLOB ne sont pas représentables en JSON : forme hexadécimale.
    if isinstance(v, bytes):
        return v.hex()
    # Infinis et NaN ne sont pas du JSON valide : forme texte.
    if isinstance(v, float) and not math.isfinite(v):
        if math.isnan(v):
            return 'NaN'
        return 'Infinity' if v > 0 else '-Infinity'
    return v


def resultat(cur):
    columns = [d[0] for d in cur.description] if cur.description else []
    rows = [[valeur(v) for v in row] for row in cur.fetchall()]
    return {'columns': columns, 'rows': rows}


def main():
    req = json.load(sys.stdin)
    conn = sqlite3.connect(':memory:')
    phase = 'schema'
    try:
        conn.executescript(req['schemaSql'])
        phase = 'setup'
        conn.executescript(req['setupSql'])
        phase = 'user'
        check = req.get('checkQuery')
        if check:
            conn.executescript(req['userSql'])
            phase = 'check'
            out = resultat(conn.execute(check))
        else:
            out = resultat(conn.execute(req['userSql']))
    except sqlite3.Error as e:
        out = {'error': str(e), 'phase': phase}
    finally:
        conn.close()
    sys.stdout.write(json.dumps(out, ensure_ascii=False, allow_nan=False))


main()
