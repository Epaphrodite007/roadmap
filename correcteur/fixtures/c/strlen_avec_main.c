#include <stddef.h>
#include <stdio.h>

size_t my_strlen(const char *s)
{
    size_t i = 0;

    while (s[i] != '\0')
        i++;
    return i;
}

int main(void)
{
    printf("%zu\n", my_strlen("abc"));
    return 0;
}
