// src/db/models/adminUser.model.js
export default (sequelize, DataTypes) => {
  const AdminUser = sequelize.define('AdminUser', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('super_admin', 'admin', 'editor'),
      allowNull: false,
      defaultValue: 'admin'
    },
    roleId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'role_id'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    lastLoginAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    tableName: 'admin_users',
    underscored: true,
    timestamps: true
  });

  AdminUser.associate = (models) => {
    AdminUser.hasMany(models.Blog, { foreignKey: 'authorId', as: 'blogs' });
    AdminUser.belongsTo(models.AdminRole, { foreignKey: 'roleId', as: 'adminRole' });
  };

  // Never expose the password hash in API responses or logs
  AdminUser.prototype.toJSON = function () {
    const values = { ...this.get() };
    delete values.password;
    values.roleName = values.adminRole?.name || values.role;
    return values;
  };

  return AdminUser;
};
