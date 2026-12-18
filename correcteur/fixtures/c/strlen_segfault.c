#include <stddef.h>

size_t my_strlen(const char *s)
{
    volatile const char *p = NULL;

    (void)s;
    return (size_t)*p;
}
