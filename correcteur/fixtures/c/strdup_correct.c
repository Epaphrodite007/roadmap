#include <stdlib.h>

char *my_strdup(const char *s)
{
    size_t n = 0;
    char *copie;

    while (s[n] != '\0')
        n++;
    copie = malloc(n + 1);
    if (copie == NULL)
        return NULL;
    for (size_t i = 0; i <= n; i++)
        copie[i] = s[i];
    return copie;
}
