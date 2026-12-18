/* Harness de l'épreuve my_strlen : affiche my_strlen(argv[1]). */
#include <stddef.h>
#include <stdio.h>

size_t my_strlen(const char *s);

int main(int argc, char **argv)
{
    if (argc < 2)
        return 2;
    printf("%zu\n", my_strlen(argv[1]));
    return 0;
}
