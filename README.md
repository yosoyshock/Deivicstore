# web: tienda Deivic Store

Next.js en Vercel + Supabase. Cómo funciona todo (dónde viven los datos y las fotos, cómo se publica, deploy y límites): ver **[../LEEME.md](../LEEME.md)**.

```bash
npm run dev                  # tienda en http://localhost:3000 (lee Supabase)
CATALOGO_LOCAL=1 npm run dev # ve el catálogo de trabajo local (no toca Supabase)
vercel deploy --prod --yes   # deploy; después: node ../herramientas/limpiar-deploys-vercel.mjs --apply
```

Las fotos de `public/catalogo/` son borrador local y **no se despliegan** (`.vercelignore`). Lo publicado vive en Supabase Storage.
