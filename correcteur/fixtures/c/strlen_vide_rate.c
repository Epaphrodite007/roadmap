#include <stddef.h>

/* Erreur classique : le compteur part de 1, la chaîne vide vaut donc 1. */
size_t my_strlen(const char *s)
{
    size_t i = 1;

    if (s[0] == '\0')
        return i;
    while (s[i] != '\0')
        i++;
    return i;
}
