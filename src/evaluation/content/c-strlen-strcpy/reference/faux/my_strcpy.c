/* Faux : oublie le '\0' final. */
#include <stddef.h>

char *my_strcpy(char *dest, char const *src)
{
    int i;

    if (dest == NULL || src == NULL)
        return NULL;
    i = 0;
    while (src[i] != '\0') {
        dest[i] = src[i];
        i++;
    }
    return dest;
}
