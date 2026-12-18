/* Harness de l'épreuve c-liste-chainee.
 * Chaque argument est une opération : "+n" ajoute n en fin de liste,
 * "-n" supprime la première occurrence de n. La liste est ensuite affichée. */
#include <stdio.h>
#include <stdlib.h>
#include "liste.h"

static void print_list(t_node const *head)
{
    if (head == NULL) {
        printf("()\n");
        return;
    }
    while (head != NULL) {
        printf("%d%s", head->value, head->next != NULL ? " " : "\n");
        head = head->next;
    }
}

int main(int argc, char **argv)
{
    t_node *head;
    int i;

    head = NULL;
    for (i = 1; i < argc; i++) {
        if (argv[i][0] == '+')
            head = list_push_back(head, atoi(argv[i] + 1));
        else if (argv[i][0] == '-')
            head = list_remove(head, atoi(argv[i] + 1));
        else
            return 2;
    }
    print_list(head);
    list_free(head);
    return 0;
}
