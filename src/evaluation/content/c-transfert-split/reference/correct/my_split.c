#include <stdlib.h>

static int count_words(char const *str, char sep)
{
    int count;
    int in_word;

    count = 0;
    in_word = 0;
    while (*str != '\0') {
        if (*str != sep && !in_word)
            count++;
        in_word = (*str != sep);
        str++;
    }
    return count;
}

static char *copy_word(char const *start, int len)
{
    char *word;
    int i;

    word = malloc(len + 1);
    if (word == NULL)
        return NULL;
    i = 0;
    while (i < len) {
        word[i] = start[i];
        i++;
    }
    word[i] = '\0';
    return word;
}

static void free_tab(char **tab)
{
    int i;

    i = 0;
    while (tab[i] != NULL) {
        free(tab[i]);
        i++;
    }
    free(tab);
}

static int fill(char **tab, char const *str, char sep)
{
    int n;
    int len;

    n = 0;
    while (*str != '\0') {
        len = 0;
        while (str[len] != '\0' && str[len] != sep)
            len++;
        if (len > 0) {
            tab[n] = copy_word(str, len);
            if (tab[n] == NULL)
                return 0;
            n++;
        }
        str += (len > 0) ? len : 1;
    }
    tab[n] = NULL;
    return 1;
}

char **my_split(char const *str, char sep)
{
    char **tab;

    if (str == NULL)
        return NULL;
    tab = malloc(sizeof(char *) * (count_words(str, sep) + 1));
    if (tab == NULL)
        return NULL;
    if (!fill(tab, str, sep)) {
        free_tab(tab);
        return NULL;
    }
    return tab;
}
