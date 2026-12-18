# Faux : le retrait ne vérifie pas le solde, le montant nul est accepté,
# le solde est un simple attribut modifiable.
class FondsInsuffisants(Exception):
    pass


class Compte:
    def __init__(self, titulaire, solde=0):
        self.titulaire = titulaire
        self.solde = solde

    def deposer(self, montant):
        self.solde += montant

    def retirer(self, montant):
        self.solde -= montant

    def __str__(self):
        return f'{self.titulaire} : {self.solde} EUR'
