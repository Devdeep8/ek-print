'use strict';

const PERMISSIONS = [
  'admin.login',
  'admin.dashboard.view',
  'admin.users.manage',
  'admin.roles.manage',
  'catalog.view',
  'catalog.manage',
  'orders.view',
  'orders.manage',
  'quotes.manage',
  'reviews.moderate',
  'content.manage',
  'coupons.manage',
  'dashboard.view',
  'cms.view',
  'cms.blogs.view',
  'audit.view',
  'users.view'
];

const DEFAULTS = {
  super_admin: PERMISSIONS,
  admin: ['admin.login', 'admin.dashboard.view', 'admin.users.manage', 'admin.roles.manage', 'content.manage', 'cms.view', 'cms.blogs.view', 'audit.view', 'users.view'],
  editor: ['admin.login', 'admin.dashboard.view', 'content.manage', 'cms.view', 'cms.blogs.view']
};

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const hasRolesTable = tables.some((table) => (typeof table === 'string' ? table : table.tableName) === 'admin_roles');
    if (!hasRolesTable) await queryInterface.createTable('admin_roles', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      description: { type: Sequelize.STRING(500), allowNull: true },
      permission_keys: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      is_system: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    const userColumns = await queryInterface.describeTable('admin_users');
    if (!userColumns.role_id) await queryInterface.addColumn('admin_users', 'role_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'admin_roles', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    const now = new Date();
    const [existingRoles] = await queryInterface.sequelize.query('SELECT name FROM admin_roles');
    const existingRoleNames = new Set(existingRoles.map(({ name }) => name));
    for (const [name, permissionKeys] of Object.entries(DEFAULTS)) {
      if (existingRoleNames.has(name)) continue;
      await queryInterface.bulkInsert('admin_roles', [{
        id: Sequelize.literal('gen_random_uuid()'),
        name,
        description: `${name.replace('_', ' ')} system role`,
        permission_keys: JSON.stringify(permissionKeys),
        is_system: true,
        created_at: now,
        updated_at: now
      }]);
    }

    await queryInterface.sequelize.query(`
      UPDATE admin_users AS users
      SET role_id = roles.id
      FROM admin_roles AS roles
      WHERE users.role::text = roles.name
    `);
    await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS admin_users_role_id ON admin_users (role_id)');
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('admin_users', ['role_id']);
    await queryInterface.removeColumn('admin_users', 'role_id');
    await queryInterface.dropTable('admin_roles');
  }
};
