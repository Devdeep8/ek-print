'use strict';

const { createHash } = require('crypto');

const ids = {
  corporate: 'a1000000-0000-4000-8000-000000000001',
  marketing: 'a1000000-0000-4000-8000-000000000002',
  identity: 'a1000000-0000-4000-8000-000000000003',
  packaging: 'a1000000-0000-4000-8000-000000000004',
  labels: 'a1000000-0000-4000-8000-000000000005',
  custom: 'a1000000-0000-4000-8000-000000000006',
  photo: 'a1000000-0000-4000-8000-000000000007',
  visitingCards: 'a2000000-0000-4000-8000-000000000001',
  product: 'a3000000-0000-4000-8000-000000000001',
  size: 'a4000000-0000-4000-8000-000000000001',
  paper: 'a4000000-0000-4000-8000-000000000002',
  sides: 'a4000000-0000-4000-8000-000000000003',
  finish: 'a4000000-0000-4000-8000-000000000004',
  sizeStandard: 'a5000000-0000-4000-8000-000000000001',
  sizeSquare: 'a5000000-0000-4000-8000-000000000002',
  paperArt: 'a5000000-0000-4000-8000-000000000003',
  paperPremium: 'a5000000-0000-4000-8000-000000000004',
  sidesSingle: 'a5000000-0000-4000-8000-000000000005',
  sidesDouble: 'a5000000-0000-4000-8000-000000000006',
  finishMatte: 'a5000000-0000-4000-8000-000000000007',
  finishGloss: 'a5000000-0000-4000-8000-000000000008',
  variantStandard: 'a6000000-0000-4000-8000-000000000001',
  variantPremium: 'a6000000-0000-4000-8000-000000000002',
  variantSquare: 'a6000000-0000-4000-8000-000000000003'
};

const optionComboHash = (combo) => {
  const canonical = Object.fromEntries(
    Object.keys(combo).sort().map((key) => [key, combo[key]])
  );
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
};

const categories = [
  { id: ids.corporate, name: 'A. Corporate Stationery', slug: 'corporate-stationery', family: 'corporate_stationery', sort_order: 1 },
  { id: ids.marketing, name: 'B. Marketing Materials', slug: 'marketing-materials', family: 'marketing_materials', sort_order: 2 },
  { id: ids.identity, name: 'C. Corporate Identity', slug: 'corporate-identity', family: 'corporate_identity', sort_order: 3 },
  { id: ids.packaging, name: 'D. Packaging', slug: 'packaging', family: 'packaging', sort_order: 4 },
  { id: ids.labels, name: 'E. Labels & Stickers', slug: 'labels-stickers', family: 'labels_stickers', sort_order: 5 },
  { id: ids.custom, name: 'F. Custom Printing', slug: 'custom-printing', family: 'custom_printing', sort_order: 6 },
  { id: ids.photo, name: 'Photo & Personalization', slug: 'photo-personalization', family: 'photo_personalization', sort_order: 7 },
  { id: ids.visitingCards, name: 'Visiting Cards', slug: 'visiting-cards', family: 'corporate_stationery', parent_id: ids.corporate, sort_order: 1 }
];

const optionGroups = [
  { id: ids.size, code: 'size', label: 'Size', sort_order: 1 },
  { id: ids.paper, code: 'paper', label: 'Paper', sort_order: 2 },
  { id: ids.sides, code: 'sides', label: 'Printed sides', sort_order: 3 },
  { id: ids.finish, code: 'finish', label: 'Finish', sort_order: 4 }
];

const options = [
  { id: ids.sizeStandard, option_group_id: ids.size, code: 'standard', label: 'Standard (90 × 54 mm)', sort_order: 1 },
  { id: ids.sizeSquare, option_group_id: ids.size, code: 'square', label: 'Square (65 × 65 mm)', price_delta_paise: 500, sort_order: 2 },
  { id: ids.paperArt, option_group_id: ids.paper, code: 'art_card_300', label: '300 gsm art card', sort_order: 1 },
  { id: ids.paperPremium, option_group_id: ids.paper, code: 'premium_matte_350', label: '350 gsm premium matte', price_delta_paise: 800, sort_order: 2 },
  { id: ids.sidesSingle, option_group_id: ids.sides, code: 'single', label: 'Single-sided', sort_order: 1 },
  { id: ids.sidesDouble, option_group_id: ids.sides, code: 'double', label: 'Double-sided', sort_order: 2 },
  { id: ids.finishMatte, option_group_id: ids.finish, code: 'matte', label: 'Matte', sort_order: 1 },
  { id: ids.finishGloss, option_group_id: ids.finish, code: 'gloss', label: 'Gloss', sort_order: 2 }
];

const variants = [
  {
    id: ids.variantStandard,
    sku: 'VC-STD-300-DBL-MAT',
    option_combo_json: { size: 'standard', paper: 'art_card_300', sides: 'double', finish: 'matte' },
    price_paise: 300,
    compare_at_paise: 400,
    weight_grams: 2
  },
  {
    id: ids.variantPremium,
    sku: 'VC-STD-350-DBL-MAT',
    option_combo_json: { size: 'standard', paper: 'premium_matte_350', sides: 'double', finish: 'matte' },
    price_paise: 380,
    compare_at_paise: 500,
    weight_grams: 2
  },
  {
    id: ids.variantSquare,
    sku: 'VC-SQ-300-DBL-GLS',
    option_combo_json: { size: 'square', paper: 'art_card_300', sides: 'double', finish: 'gloss' },
    price_paise: 340,
    compare_at_paise: 450,
    weight_grams: 2
  }
];

const tierPrices = [
  [250, 180, 120, 90],
  [320, 220, 150, 110],
  [290, 200, 135, 100]
];
const tierQuantities = [100, 250, 500, 1000];

module.exports = {
  up: async (queryInterface) => {
    const transaction = await queryInterface.sequelize.transaction();
    const now = new Date();
    const insert = (table, rows) =>
      queryInterface.bulkInsert(table, rows, { transaction });
    const timestamped = (rows) => rows.map((row) => ({
      ...row,
      created_at: now,
      updated_at: now
    }));

    const categoryRows = categories.map((category) => ({
      is_active: true,
      image_url: null,
      parent_id: null,
      ...category
    }));
    try {
      await insert(
      'categories',
      timestamped(categoryRows.filter((category) => !category.parent_id))
      );
      await insert(
      'categories',
      timestamped(categoryRows.filter((category) => category.parent_id))
      );

      await insert('products', timestamped([{
      id: ids.product,
      category_id: ids.visitingCards,
      name: 'Flagship Visiting Cards',
      slug: 'visiting-cards',
      description: 'Premium full-colour visiting cards on quality card stock, available in standard and square formats.',
      spec_json: JSON.stringify({
        productType: 'business_cards',
        artwork: ['print_ready_pdf', 'design_assistance'],
        recommendedBleedMm: 3,
        safeAreaMm: 3
      }),
      base_image: null,
      images_json: JSON.stringify([]),
      artwork_methods: ['upload', 'design_assistance'],
      lead_time_days_min: 3,
      lead_time_days_max: 5,
      is_active: true,
      is_featured: true,
      rating_avg: 0,
      rating_count: 0
      }]));

      await insert('option_groups', timestamped(
      optionGroups.map((group) => ({
        ...group,
        product_id: ids.product,
        input_type: 'select',
        input_unit: null,
        is_required: true
      }))
      ));

      await insert('options', timestamped(
      options.map((option) => ({
        price_delta_paise: 0,
        ...option
      }))
      ));

      await insert('variants', timestamped(
      variants.map((variant) => ({
        ...variant,
        option_combo_json: JSON.stringify(variant.option_combo_json),
        product_id: ids.product,
        option_combo_hash: optionComboHash(variant.option_combo_json),
        is_active: true,
        stock_status: 'made_to_order'
      }))
      ));

    const priceTiers = variants.flatMap((variant, variantIndex) =>
      tierQuantities.map((minQty, tierIndex) => ({
        id: `a7000000-0000-4000-8000-${String(variantIndex * 4 + tierIndex + 1).padStart(12, '0')}`,
        variant_id: variant.id,
        min_qty: minQty,
        price_paise: tierPrices[variantIndex][tierIndex],
        created_at: now,
        updated_at: now
      }))
    );
      await insert('price_tiers', priceTiers);
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface) => {
    await queryInterface.bulkDelete('price_tiers', {
      variant_id: variants.map((variant) => variant.id)
    }, {});
    await queryInterface.bulkDelete('variants', { product_id: ids.product }, {});
    await queryInterface.bulkDelete('options', {
      option_group_id: optionGroups.map((group) => group.id)
    }, {});
    await queryInterface.bulkDelete('option_groups', { product_id: ids.product }, {});
    await queryInterface.bulkDelete('products', { id: ids.product }, {});
    await queryInterface.bulkDelete('categories', {
      id: categories.map((category) => category.id)
    }, {});
  }
};
