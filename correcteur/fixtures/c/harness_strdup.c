/* Harness de l'épreuve my_strdup : copie argv[1], l'affiche, libère la copie. */
#include <stdio.h>
#include <stdlib.h>

char *my_strdup(const char *s);

int main(int argc, char **argv)
{
    char *copie;

    if (argc < 2)
        return 2;
    copie = my_strdup(argv[1]);
    if (copie == NULL)
        return 3;
    printf("%s\n", copie);
    free(copie);
    return 0;
}
