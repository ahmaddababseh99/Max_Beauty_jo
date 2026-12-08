'use strict';

const fs = require('fs');
const { factories } = require('@strapi/strapi');

const PHONE = /^07[789]\d{7}$/;
const CHANNELS = new Set(['whatsapp', 'call']);
const MAX_PHOTO = 5 * 1024 * 1024;
// error messages in the storefront's language (?locale=en, the default, or ar)
const MSG = {
  en: {
    name: 'Enter your name',
    phone: 'The mobile number must start with 077, 078 or 079 and have 10 digits',
    photoSize: 'The photo must be smaller than 5 MB',
    photoType: 'The photo must be JPG, PNG or WebP',
  },
  ar: {
    name: 'اكتب اسمك',
    phone: 'رقم الموبايل لازم يبلش بـ 077 أو 078 أو 079 ويكون 10 أرقام',
    photoSize: 'الصورة لازم تكون أصغر من 5 ميجا',
    photoType: 'الصورة لازم تكون JPG أو PNG أو WebP',
  },
};

/** JPEG, PNG or WebP by their first bytes (the declared type and name are not trusted). */
function sniffImage(path) {
  const fd = fs.openSync(path, 'r');
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

module.exports = factories.createCoreController('api::consultation-request.consultation-request', ({ strapi }) => ({
  // POST /api/consultation/submit?locale=en|ar  (multipart: name, phone, concern, channel, message, photo?)
  async submit(ctx) {
    const b = ctx.request.body || {};
    const m = MSG[ctx.query.locale === 'en' ? 'en' : 'ar']; // Arabic unless English is asked for (Strapi's default)
    const bad = (message, field) => {
      ctx.status = 400;
      ctx.body = { data: null, error: { status: 400, name: 'ValidationError', message, details: { field } } };
    };
    const name = String(b.name || '').trim().slice(0, 80);
    const phone = String(b.phone || '').replace(/\s/g, '');
    const channel = CHANNELS.has(b.channel) ? b.channel : 'whatsapp';
    if (!name) return bad(m.name, 'name');
    if (!PHONE.test(phone)) return bad(m.phone, 'phone');

    let photoId = null;
    const file = ctx.request.files && ctx.request.files.photo;
    if (file && !Array.isArray(file) && file.size > 0) {
      if (file.size > MAX_PHOTO) return bad(m.photoSize, 'photo');
      const type = sniffImage(file.filepath);
      if (!type) return bad(m.photoType, 'photo');
      file.mimetype = type;
      file.originalFilename = `consultation-${Date.now()}.${type.split('/')[1]}`;
      const [uploaded] = await strapi.plugin('upload').service('upload').upload({
        data: { fileInfo: { name: file.originalFilename, alternativeText: `استشارة: ${name}` } },
        files: file,
      });
      photoId = uploaded.id;
    }

    const entry = await strapi.documents('api::consultation-request.consultation-request').create({
      data: {
        name, phone, channel, request_status: 'new',
        concern: String(b.concern || '').trim().slice(0, 120) || null,
        message: String(b.message || '').trim().slice(0, 2000) || null,
        photo: photoId,
      },
    });
    ctx.body = { data: { id: entry.documentId } };
  },
}));
