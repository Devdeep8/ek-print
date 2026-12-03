'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.renameTable('email_templates', 'notification_templates');
    await queryInterface.renameColumn('notification_templates', 'body_html', 'body');
    await queryInterface.removeIndex('notification_templates', 'email_templates_event_key_unique');
    await queryInterface.addColumn('notification_templates', 'channel_type', {
      type: Sequelize.ENUM('email', 'sms', 'whatsapp', 'push'),
      allowNull: false,
      defaultValue: 'email'
    });
    await queryInterface.addColumn('notification_templates', 'provider_template_id', {
      type: Sequelize.STRING(200),
      allowNull: true
    });
    await queryInterface.addColumn('notification_templates', 'channel_config', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: {}
    });
    await queryInterface.sequelize.query(`
      UPDATE notification_templates
      SET channel_config = jsonb_strip_nulls(jsonb_build_object(
        'bodyText', body_text,
        'fromName', from_name,
        'fromEmail', from_email
      ))
    `);
    await queryInterface.removeColumn('notification_templates', 'body_text');
    await queryInterface.removeColumn('notification_templates', 'from_name');
    await queryInterface.removeColumn('notification_templates', 'from_email');
    await queryInterface.addIndex('notification_templates', ['event_key', 'channel_type'], {
      unique: true,
      name: 'notification_templates_event_channel_unique'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('notification_templates', 'notification_templates_event_channel_unique');
    await queryInterface.addColumn('notification_templates', 'body_text', { type: Sequelize.TEXT, allowNull: true });
    await queryInterface.addColumn('notification_templates', 'from_name', { type: Sequelize.STRING(150), allowNull: true });
    await queryInterface.addColumn('notification_templates', 'from_email', { type: Sequelize.STRING(255), allowNull: true });
    await queryInterface.sequelize.query(`
      UPDATE notification_templates
      SET body_text = channel_config->>'bodyText',
          from_name = channel_config->>'fromName',
          from_email = channel_config->>'fromEmail'
      WHERE channel_type = 'email'
    `);
    await queryInterface.removeColumn('notification_templates', 'channel_config');
    await queryInterface.removeColumn('notification_templates', 'provider_template_id');
    await queryInterface.removeColumn('notification_templates', 'channel_type');
    await queryInterface.renameColumn('notification_templates', 'body', 'body_html');
    await queryInterface.renameTable('notification_templates', 'email_templates');
    await queryInterface.addIndex('email_templates', ['event_key'], {
      unique: true,
      name: 'email_templates_event_key_unique'
    });
  }
};
