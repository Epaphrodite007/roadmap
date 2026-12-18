/* Harness de l'épreuve c-strlen-strcpy : appelle my_strlen et my_strcpy selon argv[1]. */
#include <stdio.h>
#include <string.h>

int my_strlen(char const *str);
char *my_strcpy(char *dest, char const *src);

static void test_len(char const *arg)
{
    printf("%d\n", my_strlen(arg));
}

static void test_cpy(char const *arg)
{
    char buf[8192];
    char *ret;

    /* Tampon rempli de 'X' : un '\0' final oublié se voit à l'affichage. */
    memset(buf, 'X', sizeof(buf) - 1);
    buf[sizeof(buf) - 1] = '\0';
    ret = my_strcpy(buf, arg);
    printf("%s|%d\n", buf, ret == buf);
}

static void test_cpy_null(void)
{
    char buf[8];
    char const *r1;
    char const *r2;

    r1 = my_strcpy(NULL, "abc");
    r2 = my_strcpy(buf, NULL);
    printf("%s %s\n", r1 == NULL ? "null" : "non-null",
        r2 == NULL ? "null" : "non-null");
}

int main(int argc, char **argv)
{
    if (argc < 2)
        return 2;
    if (strcmp(argv[1], "len") == 0 && argc == 3)
        test_len(argv[2]);
    else if (strcmp(argv[1], "cpy") == 0 && argc == 3)
        test_cpy(argv[2]);
    else if (strcmp(argv[1], "len-null") == 0)
        printf("%d\n", my_strlen(NULL));
    else if (strcmp(argv[1], "cpy-null") == 0)
        test_cpy_null();
    else
        return 2;
    return 0;
}
