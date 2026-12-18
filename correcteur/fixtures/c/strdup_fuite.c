#include <stdlib.h>

/* Fuite : un tampon intermédiaire alloué n'est jamais libéré. */
char *my_strdup(const char *s)
{
    size_t n = 0;
    char *tampon;
    char *copie;

    while (s[n] != '\0')
        n++;
    tampon = malloc(n + 1);
    copie = malloc(n + 1);
    if (tampon == NULL || copie == NULL)
        return NULL;
    for (size_t i = 0; i <= n; i++)
        tampon[i] = s[i];
    for (size_t i = 0; i <= n; i++)
        copie[i] = tampon[i];
    return copie;
}
