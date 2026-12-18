/* Harness de l'épreuve c-transfert-split.
 * argv[1] : la chaîne à découper ; argv[2] : le séparateur (premier caractère).
 * Affiche le nombre de champs puis chaque champ entre crochets, et libère tout. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char **my_split(char const *str, char sep);

static void test_null(void)
{
    char **tab;

    tab = my_split(NULL, ',');
    printf("%s\n", tab == NULL ? "null" : "non-null");
    free(tab);
}

static int test_split(char const *str, char sep)
{
    char **tab;
    int n;

    tab = my_split(str, sep);
    if (tab == NULL) {
        printf("null\n");
        return 3;
    }
    n = 0;
    while (tab[n] != NULL)
        n++;
    printf("%d\n", n);
    for (int i = 0; i < n; i++) {
        printf("[%s]\n", tab[i]);
        free(tab[i]);
    }
    free(tab);
    return 0;
}

int main(int argc, char **argv)
{
    if (argc == 2 && strcmp(argv[1], "--null") == 0) {
        test_null();
        return 0;
    }
    if (argc != 3 || argv[2][0] == '\0')
        return 2;
    return test_split(argv[1], argv[2][0]);
}
