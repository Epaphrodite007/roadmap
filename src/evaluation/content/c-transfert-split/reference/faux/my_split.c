/* Faux : conserve les champs vides (« a,,b » donne trois champs). */
#include <stdlib.h>

static int count_fields(char const *str, char sep)
{
    int count;

    count = 1;
    while (*str != '\0') {
        if (*str == sep)
            count++;
        str++;
    }
    return count;
}

static char *copy_field(char const *start, int len)
{
    char *word;
    int i;

    word = malloc(len + 1);
    if (word == NULL)
        return NULL;
    for (i = 0; i < len; i++)
        word[i] = start[i];
    word[len] = '\0';
    return word;
}

char **my_split(char const *str, char sep)
{
    char **tab;
    int n;
    int len;

    if (str == NULL)
        return NULL;
    tab = malloc(sizeof(char *) * (count_fields(str, sep) + 1));
    if (tab == NULL)
        return NULL;
    n = 0;
    for (;;) {
        len = 0;
        while (str[len] != '\0' && str[len] != sep)
            len++;
        tab[n++] = copy_field(str, len);
        if (str[len] == '\0')
            break;
        str += len + 1;
    }
    tab[n] = NULL;
    return tab;
}
