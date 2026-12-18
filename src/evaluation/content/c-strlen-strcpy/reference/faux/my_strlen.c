/* Faux : s'arrête au premier espace et ne traite pas NULL. */
int my_strlen(char const *str)
{
    int len;

    len = 0;
    while (str[len] != '\0' && str[len] != ' ')
        len++;
    return len;
}
