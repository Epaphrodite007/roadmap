class FondsInsuffisants(Exception):
    """Le solde ne couvre pas le retrait demandé."""


class Compte:
    def __init__(self, titulaire, solde=0):
        if solde < 0:
            raise ValueError('solde initial negatif')
        self.titulaire = titulaire
        self._solde = solde

    @property
    def solde(self):
        return self._solde

    def deposer(self, montant):
        if montant <= 0:
            raise ValueError('montant invalide')
        self._solde += montant

    def retirer(self, montant):
        if montant <= 0:
            raise ValueError('montant invalide')
        if montant > self._solde:
            raise FondsInsuffisants(f'solde {self._solde}, retrait {montant}')
        self._solde -= montant

    def __str__(self):
        return f'{self.titulaire} : {self._solde} EUR'
