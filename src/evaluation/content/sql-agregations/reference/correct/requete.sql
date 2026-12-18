SELECT c.nom, COUNT(o.id) AS nb, SUM(o.montant) AS total FROM clients c JOIN commandes o ON o.client_id = c.id GROUP BY c.id HAVING COUNT(o.id) >= 2 ORDER BY total DESC, c.nom ASC;
