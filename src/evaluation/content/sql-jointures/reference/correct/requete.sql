SELECT c.nom, o.montant FROM clients c LEFT JOIN commandes o ON o.client_id = c.id ORDER BY c.nom, o.montant;
