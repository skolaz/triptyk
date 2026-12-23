# Triptyk

Ett svenskt New School Roleplaying med fokus på enkelhet och kreativitet.

## Spelboken

Webbplatsen läser kapitlen direkt från `kapitel/`. Kapitelmenyn har sök, kan döljas och öppnas igen, och fungerar även på mobil.

## GitHub Pages

Webbplatsen publiceras automatiskt av workflowet **Publicera GitHub Pages** när ändringar landar på `main`. I repositoryts inställningar ska **Settings → Pages → Build and deployment → Source** vara satt till **GitHub Actions**. Efter första publiceringen finns sidan på `https://skolaz.github.io/triptyk/`.

För lokal förhandsvisning, kör en statisk webbserver från repositoryts rot, till exempel:

```sh
python3 -m http.server 8000
```

Öppna sedan `http://localhost:8000`.
