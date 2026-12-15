#include <stddef.h>

/* Boucle infinie : la condition ne change jamais. */
size_t my_strlen(const char *s)
{
    size_t i = 0;

    (void)s;
    while (1)
        i++;
    return i;
}
