/* En-tête fourni par l'épreuve c-liste-chainee. */
#ifndef LISTE_H
#define LISTE_H

typedef struct s_node {
    int value;
    struct s_node *next;
} t_node;

t_node *list_push_back(t_node *head, int value);
t_node *list_remove(t_node *head, int value);
void list_free(t_node *head);

#endif
