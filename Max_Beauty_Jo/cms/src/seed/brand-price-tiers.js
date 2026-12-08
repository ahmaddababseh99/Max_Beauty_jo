'use strict';

// Price level of a brand, for the skin quiz's budget answer while products have no price (owner's request
// 2026-12-06: "filter the products by price from your knowledge"). An estimate from typical shelf prices of these
// brands in Jordanian pharmacies, matched to the quiz's budget limits (Store settings → budget_eco_max / budget_mid_max,
// 12 and 25 JD): eco = mostly up to 12 JD a product, mid = 12–25 JD, prem = above 25 JD.
// Only brands known well enough are listed; the others stay empty (neutral). The owner edits the level per brand in
// Strapi (Brands → price_tier). A product with a real price always uses its price instead.
//
// Applied by the patch 2026-12-06-budget-limits-and-brand-tiers, which only fills empty fields.

const TIERS = {
  eco: [
    'sebamed', 'garnier', 'loreal', 'bio-balance', 'palmer-s', 'raghad-organics', 'beesline', 'qv', 'novaclear',
    'the-purest-solution', 'farmasi', 'cetaphil', 'pharmaceris', 'topicrem', 'lacabine', 'dermedic', 'nivea',
    'neutrogena', 'the-ordinary', 'johnson', 'vaseline', 'bio-oil', 'carroten',
  ],
  mid: [
    'la-roche-posay', 'vichy', 'rilastil', 'cantabria-labs', 'uriage', 'isdin', 'svr', 'noreva', 'eucerin', 'bioderma',
    'avene', 'codexial', 'acm', 'isis-pharma', 'youth-lab', 'sesderma', 'cerave', 'sensilis', 'ducray', 'difa-cooper',
    'synchroline', 'bionike', 'remescar', 'novexpert', 'incarose', 'frezyderm', 'babe', 'ivatherm', 'dermagor',
    'dermasence', 'cebelia', 'australian-gold', 'mustela',
  ],
  prem: ['filorga', 'anubis', 'fillerina', 'exuviance', 'eltamd', 'payot-paris', 'dermaceutic', 'esthederm', 'atache'],
};

/** brand slug → 'eco' | 'mid' | 'prem' */
const BRAND_PRICE_TIERS = Object.fromEntries(Object.entries(TIERS).flatMap(([tier, slugs]) => slugs.map((s) => [s, tier])));

module.exports = { BRAND_PRICE_TIERS };
