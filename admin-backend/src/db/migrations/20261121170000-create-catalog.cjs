'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('categories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      slug: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      family: {
        type: Sequelize.ENUM(
          'corporate_stationery',
          'marketing_materials',
          'corporate_identity',
          'packaging',
          'labels_stickers',
          'custom_printing',
          'photo_personalization'
        ),
        allowNull: false
      },
      parent_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      image_url: {
        type: Sequelize.STRING,
        allowNull: true
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.createTable('products', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      category_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      slug: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      spec_json: {
        type: Sequelize.JSONB,
        allowNull: true
      },
      base_image: {
        type: Sequelize.STRING,
        allowNull: true
      },
      images_json: {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: []
      },
      artwork_methods: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        allowNull: false,
        defaultValue: ['upload', 'design_assistance']
      },
      lead_time_days_min: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 3
      },
      lead_time_days_max: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 7
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      is_featured: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      rating_avg: {
        type: Sequelize.DECIMAL(3, 2),
        allowNull: false,
        defaultValue: 0
      },
      rating_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.createTable('option_groups', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'products',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      code: {
        type: Sequelize.STRING,
        allowNull: false
      },
      label: {
        type: Sequelize.STRING,
        allowNull: false
      },
      input_type: {
        type: Sequelize.ENUM('select', 'text', 'number'),
        allowNull: false,
        defaultValue: 'select'
      },
      input_unit: {
        type: Sequelize.ENUM('mm', 'cm', 'in'),
        allowNull: true
      },
      is_required: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.createTable('options', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      option_group_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'option_groups',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      code: {
        type: Sequelize.STRING,
        allowNull: false
      },
      label: {
        type: Sequelize.STRING,
        allowNull: false
      },
      price_delta_paise: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.createTable('variants', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'products',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      sku: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      option_combo_json: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {}
      },
      option_combo_hash: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      price_paise: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      compare_at_paise: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      weight_grams: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      stock_status: {
        type: Sequelize.ENUM('in_stock', 'made_to_order'),
        allowNull: false,
        defaultValue: 'made_to_order'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.createTable('price_tiers', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      variant_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'variants',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      min_qty: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      price_paise: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('categories', ['parent_id']);
    await queryInterface.addIndex('categories', ['family']);
    await queryInterface.addIndex('products', ['category_id']);
    await queryInterface.addIndex('products', ['is_active']);
    await queryInterface.addIndex('products', ['is_featured']);
    await queryInterface.addIndex('option_groups', ['product_id']);
    await queryInterface.addIndex('option_groups', ['product_id', 'code'], { unique: true });
    await queryInterface.addIndex('options', ['option_group_id']);
    await queryInterface.addIndex('options', ['option_group_id', 'code'], { unique: true });
    await queryInterface.addIndex('variants', ['product_id']);
    await queryInterface.addIndex('variants', ['product_id', 'option_combo_hash'], { unique: true });
    await queryInterface.addIndex('price_tiers', ['variant_id']);
    await queryInterface.addIndex('price_tiers', ['variant_id', 'min_qty'], { unique: true });
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('price_tiers');
    await queryInterface.dropTable('variants');
    await queryInterface.dropTable('options');
    await queryInterface.dropTable('option_groups');
    await queryInterface.dropTable('products');
    await queryInterface.dropTable('categories');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_variants_stock_status";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_option_groups_input_unit";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_option_groups_input_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_categories_family";');
  }
};
