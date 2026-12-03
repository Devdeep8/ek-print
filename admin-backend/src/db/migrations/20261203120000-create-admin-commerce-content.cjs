'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const common = (tableName) => ({
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      deleted_at: { type: Sequelize.DATE, allowNull: true }
    });

    await queryInterface.createTable('categories', {
      ...common(), name: { type: Sequelize.STRING(150), allowNull: false },
      slug: { type: Sequelize.STRING(180), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      image_url: { type: Sequelize.STRING(2048), allowNull: true },
      parent_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'categories', key: 'id' }, onDelete: 'SET NULL' },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true }
    });

    await queryInterface.createTable('products', {
      ...common(), name: { type: Sequelize.STRING(200), allowNull: false },
      slug: { type: Sequelize.STRING(220), allowNull: false, unique: true },
      sku: { type: Sequelize.STRING(100), allowNull: true, unique: true },
      category_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'categories', key: 'id' }, onDelete: 'SET NULL' },
      short_description: { type: Sequelize.TEXT, allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      price_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      compare_at_paise: { type: Sequelize.BIGINT, allowNull: true },
      stock: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_featured: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      images: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      spec_json: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} }
    });

    await queryInterface.createTable('banners', {
      ...common(), title: { type: Sequelize.STRING(200), allowNull: false }, subtitle: { type: Sequelize.STRING(300), allowNull: true },
      image_url: { type: Sequelize.STRING(2048), allowNull: false }, mobile_image_url: { type: Sequelize.STRING(2048), allowNull: true },
      link_url: { type: Sequelize.STRING(2048), allowNull: true }, placement: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'home' },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true }, starts_at: { type: Sequelize.DATE, allowNull: true }, ends_at: { type: Sequelize.DATE, allowNull: true }
    });

    await queryInterface.createTable('content_pages', {
      ...common(), title: { type: Sequelize.STRING(200), allowNull: false }, slug: { type: Sequelize.STRING(220), allowNull: false, unique: true },
      content: { type: Sequelize.TEXT, allowNull: true }, status: { type: Sequelize.ENUM('draft', 'published', 'archived'), allowNull: false, defaultValue: 'draft' },
      meta_title: { type: Sequelize.STRING(200), allowNull: true }, meta_description: { type: Sequelize.STRING(500), allowNull: true }, published_at: { type: Sequelize.DATE, allowNull: true }
    });

    await queryInterface.createTable('enquiries', {
      ...common(), name: { type: Sequelize.STRING(150), allowNull: false }, email: { type: Sequelize.STRING(255), allowNull: true }, phone: { type: Sequelize.STRING(20), allowNull: false },
      subject: { type: Sequelize.STRING(200), allowNull: true }, message: { type: Sequelize.TEXT, allowNull: false },
      status: { type: Sequelize.ENUM('new', 'in_progress', 'resolved', 'closed'), allowNull: false, defaultValue: 'new' },
      assigned_to: { type: Sequelize.UUID, allowNull: true, references: { model: 'admin_users', key: 'id' }, onDelete: 'SET NULL' },
      admin_notes: { type: Sequelize.TEXT, allowNull: true }
    });

    await queryInterface.createTable('email_templates', {
      ...common(), event_key: { type: Sequelize.STRING(100), allowNull: false }, name: { type: Sequelize.STRING(150), allowNull: false },
      subject: { type: Sequelize.STRING(300), allowNull: true }, body_html: { type: Sequelize.TEXT, allowNull: false },
      body_text: { type: Sequelize.TEXT, allowNull: true }, variables: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true }, from_name: { type: Sequelize.STRING(150), allowNull: true }, from_email: { type: Sequelize.STRING(255), allowNull: true }
    });
    await queryInterface.addIndex('email_templates', ['event_key'], { unique: true, name: 'email_templates_event_key_unique' });

    await queryInterface.createTable('abandoned_carts', {
      ...common(), customer_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'customers', key: 'id' }, onDelete: 'SET NULL' },
      guest_email: { type: Sequelize.STRING(255), allowNull: true }, guest_phone: { type: Sequelize.STRING(20), allowNull: true },
      cart_data: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] }, subtotal_paise: { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.ENUM('active', 'recovered', 'expired'), allowNull: false, defaultValue: 'active' }, last_activity_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }, recovery_sent_at: { type: Sequelize.DATE, allowNull: true }
    });

    await queryInterface.addColumn('customers', 'email', { type: Sequelize.STRING(255), allowNull: true });
    await queryInterface.addColumn('customers', 'address', { type: Sequelize.TEXT, allowNull: true });
    await queryInterface.addIndex('customers', ['email']);

    await queryInterface.addColumn('orders', 'status', { type: Sequelize.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'), allowNull: false, defaultValue: 'pending' });
    await queryInterface.addColumn('orders', 'payment_status', { type: Sequelize.ENUM('unpaid', 'partially_paid', 'paid', 'refunded'), allowNull: false, defaultValue: 'unpaid' });
    await queryInterface.addColumn('orders', 'shipping_address', { type: Sequelize.JSONB, allowNull: true });
    await queryInterface.addColumn('orders', 'tracking_number', { type: Sequelize.STRING(100), allowNull: true });
    await queryInterface.addColumn('orders', 'admin_notes', { type: Sequelize.TEXT, allowNull: true });

    await queryInterface.sequelize.query("CREATE INDEX IF NOT EXISTS products_is_active_idx ON products (is_active)");
    await queryInterface.addIndex('banners', ['placement', 'is_active']);
    await queryInterface.addIndex('enquiries', ['status']);
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('orders', 'admin_notes');
    await queryInterface.removeColumn('orders', 'tracking_number');
    await queryInterface.removeColumn('orders', 'shipping_address');
    await queryInterface.removeColumn('orders', 'payment_status');
    await queryInterface.removeColumn('orders', 'status');
    await queryInterface.removeIndex('customers', ['email']);
    await queryInterface.removeColumn('customers', 'address');
    await queryInterface.removeColumn('customers', 'email');
    for (const table of ['abandoned_carts','email_templates','enquiries','content_pages','banners','products','categories']) {
      await queryInterface.dropTable(table);
    }
  }
};
