export default (sequelize, DataTypes) => {
  const AdminRole = sequelize.define('AdminRole', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(500), allowNull: true },
    permissionKeys: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    isSystem: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, { tableName: 'admin_roles', underscored: true, timestamps: true });

  AdminRole.associate = (models) => {
    AdminRole.hasMany(models.AdminUser, { foreignKey: 'roleId', as: 'members' });
  };
  return AdminRole;
};
