/* Harness de l'épreuve c-strdup : appelle my_strdup, affiche, puis libère la copie. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *my_strdup(char const *src);

static void test_dup(char const *arg)
{
    char *copy;

    copy = my_strdup(arg);
    if (copy == NULL) {
        printf("null\n");
        return;
    }
    printf("%s|%zu|%d\n", copy, strlen(copy), copy != arg);
    free(copy);
}

/* La copie est indépendante : modifier la copie ne touche pas l'original. */
static void test_indep(char const *arg)
{
    char *source;
    char *copy;

    source = malloc(strlen(arg) + 1);
    if (source == NULL)
        return;
    strcpy(source, arg);
    copy = my_strdup(source);
    if (copy != NULL && copy[0] != '\0')
        copy[0] = '#';
    printf("%s|%s\n", source, copy == NULL ? "null" : copy);
    free(copy);
    free(source);
}

static void test_null(void)
{
    char *copy;

    copy = my_strdup(NULL);
    printf("%s\n", copy == NULL ? "null" : "non-null");
    free(copy);
}

int main(int argc, char **argv)
{
    if (argc < 2)
        return 2;
    if (strcmp(argv[1], "dup") == 0 && argc == 3)
        test_dup(argv[2]);
    else if (strcmp(argv[1], "indep") == 0 && argc == 3)
        test_indep(argv[2]);
    else if (strcmp(argv[1], "null") == 0)
        test_null();
    else
        return 2;
    return 0;
}
