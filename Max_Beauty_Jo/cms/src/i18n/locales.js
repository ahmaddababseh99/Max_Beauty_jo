'use strict';

// The store has two languages: Arabic (ar) and English (en). Arabic is Strapi's default locale (owner's choice,
// 2026-12-04): the admin opens on it, and API calls without ?locale get it.
const LOCALES = [
  { code: 'ar', name: 'Arabic (ar)' },
  { code: 'en', name: 'English (en)' },
];
const DEFAULT_LOCALE = 'ar';

const service = (strapi) => strapi.plugin('i18n').service('locales');

/** Creates whichever of the two locales is missing. */
async function ensureLocales(strapi) {
  for (const l of LOCALES) {
    if (!(await service(strapi).findByCode(l.code))) await service(strapi).create({ code: l.code, name: l.name });
  }
}

const getDefaultLocale = (strapi) => service(strapi).getDefaultLocale();
const setDefaultLocale = (strapi, code) => service(strapi).setDefaultLocale({ code });

module.exports = { LOCALES, DEFAULT_LOCALE, ensureLocales, getDefaultLocale, setDefaultLocale };
