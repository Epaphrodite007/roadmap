#include <stddef.h>

int my_strlen(char const *str)
{
    int len;

    if (str == NULL)
        return -1;
    len = 0;
    while (str[len] != '\0')
        len++;
    return len;
}
