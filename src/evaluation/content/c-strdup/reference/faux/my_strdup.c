/* Faux : oublie la place du '\0' (écriture hors du bloc, vue par valgrind). */
#include <stdlib.h>

static int str_len(char const *s)
{
    int n;

    n = 0;
    while (s[n] != '\0')
        n++;
    return n;
}

char *my_strdup(char const *src)
{
    char *copy;
    int i;

    if (src == NULL)
        return NULL;
    copy = malloc(str_len(src));
    if (copy == NULL)
        return NULL;
    i = 0;
    while (src[i] != '\0') {
        copy[i] = src[i];
        i++;
    }
    copy[i] = '\0';
    return copy;
}
