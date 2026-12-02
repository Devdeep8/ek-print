'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('design_assets', 'cloudinary_public_id', {
      type: Sequelize.STRING(255),
      allowNull: true
    });
    await queryInterface.addColumn('design_assets', 'url', {
      type: Sequelize.TEXT,
      allowNull: true
    });
    await queryInterface.changeColumn('design_assets', 'content', {
      type: Sequelize.BLOB,
      allowNull: true
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('design_assets', 'content', {
      type: Sequelize.BLOB,
      allowNull: false
    });
    await queryInterface.removeColumn('design_assets', 'url');
    await queryInterface.removeColumn('design_assets', 'cloudinary_public_id');
  }
};
