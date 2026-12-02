'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('design_projects', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false, defaultValue: Sequelize.UUIDV4 },
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      product_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'products', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT'
      },
      name: { type: Sequelize.STRING(160), allowNull: false },
      schema_version: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      revision: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      document_json: { type: Sequelize.JSONB, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false }
    });
    await queryInterface.addIndex('design_projects', ['user_id', 'updated_at'], { name: 'design_projects_user_updated_idx' });
    await queryInterface.addIndex('design_projects', ['product_id'], { name: 'design_projects_product_idx' });

    await queryInterface.createTable('design_assets', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false, defaultValue: Sequelize.UUIDV4 },
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      file_name: { type: Sequelize.STRING(255), allowNull: false },
      mime_type: { type: Sequelize.STRING(64), allowNull: false },
      byte_size: { type: Sequelize.INTEGER, allowNull: false },
      sha256: { type: Sequelize.STRING(64), allowNull: false },
      content: { type: Sequelize.BLOB, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false }
    });
    await queryInterface.addIndex('design_assets', ['user_id', 'created_at'], { name: 'design_assets_user_created_idx' });
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('design_assets');
    await queryInterface.dropTable('design_projects');
  }
};
