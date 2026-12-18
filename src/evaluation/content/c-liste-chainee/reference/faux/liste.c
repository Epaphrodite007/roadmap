/* Faux : list_remove détache le maillon sans le libérer (fuite mémoire). */
#include <stdlib.h>
#include "liste.h"

static t_node *new_node(int value)
{
    t_node *node;

    node = malloc(sizeof(t_node));
    if (node == NULL)
        return NULL;
    node->value = value;
    node->next = NULL;
    return node;
}

t_node *list_push_back(t_node *head, int value)
{
    t_node *node;
    t_node *cur;

    node = new_node(value);
    if (node == NULL)
        return head;
    if (head == NULL)
        return node;
    cur = head;
    while (cur->next != NULL)
        cur = cur->next;
    cur->next = node;
    return head;
}

t_node *list_remove(t_node *head, int value)
{
    t_node *cur;
    t_node *dead;

    if (head == NULL)
        return NULL;
    if (head->value == value) {
        dead = head;
        head = head->next;
        return head;
    }
    cur = head;
    while (cur->next != NULL && cur->next->value != value)
        cur = cur->next;
    if (cur->next != NULL) {
        dead = cur->next;
        cur->next = dead->next;
    }
    return head;
}

void list_free(t_node *head)
{
    t_node *next;

    while (head != NULL) {
        next = head->next;
        free(head);
        head = next;
    }
}
