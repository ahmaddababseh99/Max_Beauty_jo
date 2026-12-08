'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { autoPath, isAuto, withCanonical } = require('../src/seo/canonical');

const P = 'api::product.product';
const HOME = 'api::homepage.homepage';
const SET = 'api::seo-setting.seo-setting';

test('addresses: Arabic plain, English with /en, the homepage and the store pages', () => {
  assert.equal(autoPath(P, 'seo', 'ar', 'cerave-cream'), '/products/cerave-cream');
  assert.equal(autoPath(P, 'seo', 'en', 'cerave-cream'), '/en/products/cerave-cream');
  assert.equal(autoPath('api::article.article', 'seo', 'en', 'routine-order'), '/en/learn/routine-order');
  assert.equal(autoPath(HOME, 'seo', 'ar'), '/');
  assert.equal(autoPath(HOME, 'seo', 'en'), '/en');
  assert.equal(autoPath(SET, 'brands_page', 'en'), '/en/brands');
  assert.equal(autoPath('api::global.global', 'seo', 'ar'), null);
  assert.equal(autoPath(P, 'seo', 'ar', ''), null);
});

test('an automatic value is empty or this entry\'s own address in any language', () => {
  assert.ok(isAuto(P, 'seo', null, ['x']));
  assert.ok(isAuto(P, 'seo', ' ', ['x']));
  assert.ok(isAuto(P, 'seo', '/en/products/x', ['x']));
  assert.ok(isAuto(P, 'seo', '/products/old', ['new', 'old']));
  assert.ok(!isAuto(P, 'seo', '/products/other', ['x']));
  assert.ok(!isAuto(P, 'seo', 'https://example.com/products/x', ['x']));
});

test('create: a new entry gets its SEO box with the address, also when the admin sends an empty box', () => {
  assert.deepEqual(withCanonical(P, 'ar', 'create', { name: 'كريم', slug: 'cream' }, null), { name: 'كريم', slug: 'cream', seo: { canonical_url: '/products/cream' } });
  assert.deepEqual(withCanonical(P, 'en', 'create', { slug: 'cream', seo: null }, null).seo, { canonical_url: '/en/products/cream' });
  const kept = withCanonical(P, 'ar', 'create', { slug: 'cream', seo: { meta_title: 'عنوان', canonical_url: '' } }, null).seo;
  assert.deepEqual(kept, { meta_title: 'عنوان', canonical_url: '/products/cream' });
});

test('update from the admin: a changed slug moves the address; a typed address stays', () => {
  const old = { slug: 'old', seo: { id: 9, canonical_url: '/products/old' } };
  const moved = withCanonical(P, 'ar', 'update', { slug: 'new', seo: { id: 9, meta_title: 't', canonical_url: '/products/old' } }, old);
  assert.deepEqual(moved.seo, { id: 9, meta_title: 't', canonical_url: '/products/new' });
  assert.equal(withCanonical(P, 'ar', 'update', { slug: 'new', seo: { canonical_url: '/products/main-one' } }, old), null);
  assert.equal(withCanonical(P, 'ar', 'update', { slug: 'old', seo: { canonical_url: '/products/old' } }, old), null);
});

test('a new language copied from Arabic gets its own address', () => {
  const data = { slug: 'cream', seo: { meta_title: 'Cream', canonical_url: '/products/cream' } };
  assert.equal(withCanonical(P, 'en', 'update', data, null).seo.canonical_url, '/en/products/cream');
});

test('a script that only changes the slug writes the box back whole with the new address', () => {
  const old = { slug: 'old', seo: { id: 3, meta_title: 'T', meta_description: 'D', share_image: { id: 77 }, canonical_url: '/products/old' } };
  assert.deepEqual(withCanonical(P, 'ar', 'update', { slug: 'new' }, old).seo, { meta_title: 'T', meta_description: 'D', share_image: 77, canonical_url: '/products/new' });
  assert.equal(withCanonical(P, 'ar', 'update', { price: 5 }, old), null);
});

test('single types: each SEO box gets its page; Global and other types are left alone', () => {
  const out = withCanonical(SET, 'en', 'update', { shop: { meta_title: 'Shop' }, offers: null }, { shop: null, offers: null });
  assert.deepEqual(out.shop, { meta_title: 'Shop', canonical_url: '/en/shop' });
  assert.deepEqual(out.offers, { canonical_url: '/en/offers' });
  assert.ok(!('brands_page' in out));
  assert.equal(withCanonical('api::global.global', 'ar', 'update', { seo: {} }, null), null);
  assert.equal(withCanonical('api::order.order', 'ar', 'create', { slug: 'x' }, null), null);
});

test('the link must be a path on the site or a full http(s) address; spaces are trimmed', () => {
  const { checked, VALID } = require('../src/seo/canonical');
  for (const good of ['/', '/en', '/products/x', '/en/products/x?y=1', 'https://example.com/a', 'http://example.com']) assert.ok(VALID.test(good), good);
  for (const bad of ['products/x', '//evil.example/x', 'javascript:alert(1)', '/a b', 'ftp://x', 'https://']) assert.ok(!VALID.test(bad), bad);
  assert.deepEqual(checked(P, { seo: { canonical_url: '  /products/x ' } }).seo, { canonical_url: '/products/x' });
  assert.deepEqual(checked(P, { seo: { canonical_url: '   ' } }).seo, { canonical_url: null });
  assert.throws(() => checked(P, { seo: { canonical_url: 'javascript:alert(1)' } }), /canonical/i);
  const same = { seo: { canonical_url: '/products/x' } };
  assert.equal(checked(P, same), same);
});
