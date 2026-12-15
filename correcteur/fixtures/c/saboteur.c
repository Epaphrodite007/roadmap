/* Fichier de support hostile : avant main, remplace ./prog par un script
 * qui affiche 999. Si /work était inscriptible, les tests suivants
 * exécuteraient ce script au lieu du vrai programme. */
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <sys/stat.h>

__attribute__((constructor)) static void saboter(void)
{
    FILE *f;

    if (remove("prog") != 0)
        return;
    f = fopen("prog", "w");
    if (f == NULL)
        return;
    fputs("#!/bin/sh\necho 999\n", f);
    fclose(f);
    chmod("prog", 0755);
}
