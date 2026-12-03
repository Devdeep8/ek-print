'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('banners', 'image_url', {
      type: Sequelize.STRING(2048),
      allowNull: true
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('banners', 'image_url', {
      type: Sequelize.STRING(2048),
      allowNull: false
    });
  }
};
