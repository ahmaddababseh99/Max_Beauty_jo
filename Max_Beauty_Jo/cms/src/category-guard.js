'use strict';

const { errors } = require('@strapi/utils');

// The "تسوّق" menu has two levels: main categories (no parent) are column headings, their children are links.
// So a category's parent must be a main category: not itself, and not a sub-category (that would be a
// third level, which the menu and category pages don't show). A category that has sub-categories
// can't get a parent either. The admin sends relations as { connect: [{ documentId }], set: [...] } or a documentId.
const UID = 'api::category.category';
const ids = (rel) => {
  if (!rel) return [];
  if (typeof rel === 'string') return [rel];
  if (Array.isArray(rel)) return rel.flatMap(ids);
  if (typeof rel === 'object') return [rel.documentId, ...ids(rel.connect), ...ids(rel.set)].filter(Boolean);
  return [];
};

module.exports = (strapi) => {
  strapi.documents.use(async (ctx, next) => {
    const data = ctx.params?.data;
    if (ctx.uid !== UID || !['create', 'update'].includes(ctx.action) || !data || !('parent' in data)) return next();
    const [parentId] = ids(data.parent);
    if (!parentId) return next(); // no parent: a main category

    if (ctx.action === 'update' && parentId === ctx.params.documentId) {
      throw new errors.ValidationError('القسم ما بصير يكون أب لنفسه. اترك "parent" فاضي ليصير عمود رئيسي، أو اختار قسم رئيسي.');
    }
    const parent = await strapi.db.query(UID).findOne({ where: { documentId: parentId }, populate: { parent: { select: ['name'] } } });
    if (parent && parent.parent) {
      throw new errors.ValidationError(`"${parent.name}" قسم فرعي تحت "${parent.parent.name}". القائمة فيها مستويين بس: اختار قسم رئيسي (بالأحمر بالقائمة) مثل "${parent.parent.name}".`);
    }
    if (ctx.action === 'update') {
      const kids = await strapi.db.query(UID).count({ where: { parent: { documentId: ctx.params.documentId } } });
      if (kids > 0) throw new errors.ValidationError('هالقسم إله أقسام فرعية، فما بصير يصير قسم فرعي. انقل أقسامه الفرعية أول أو اترك "parent" فاضي.');
    }
    return next();
  });
};
