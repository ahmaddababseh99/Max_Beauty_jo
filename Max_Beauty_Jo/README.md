# Nadra (نَضرة)

Monorepo: `cms/` is Strapi 5 (all content), `web/` is the Next.js storefront. Read `CLAUDE.md` first.

## Run locally

```bash
npm run setup                      # installs root, cms and web
cp cms/.env.example cms/.env       # then replace every "tobemodified"
cp web/.env.example web/.env.local # REVALIDATE_SECRET = STOREFRONT_REVALIDATE_SECRET from cms/.env
npm run dev                        # Strapi on :1337 (admin: /admin) + Next on :3000
```

The first Strapi start seeds the demo content. On every start it also registers the
**Storefront revalidate** webhook (Settings → Webhooks) from `STOREFRONT_URL` and
`STOREFRONT_REVALIDATE_SECRET`, so pressing **Publish** refreshes the site immediately.

## Checks

```bash
npm run check   # web: type-check, lint, unit tests
```
