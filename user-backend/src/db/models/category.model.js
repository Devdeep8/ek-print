// src/db/models/category.model.js
export default (sequelize, DataTypes) => {
  const Category = sequelize.define('Category', {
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
    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        is: /^[a-z0-9]+(?:-[a-z0-9]+)*$/
      }
    },
    family: {
      // Client catalog family A–F + photo/personalization — drives storefront nav
      type: DataTypes.ENUM(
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
    parentId: {
      // Self-reference — tree is 2 levels max (root family → leaf category)
      type: DataTypes.UUID,
      allowNull: true
    },
    imageUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  }, {
    tableName: 'categories',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['parent_id'] },
      { fields: ['family'] }
    ]
  });

  Category.associate = (models) => {
    Category.belongsTo(models.Category, { foreignKey: 'parentId', as: 'parent' });
    Category.hasMany(models.Category, { foreignKey: 'parentId', as: 'children' });
    Category.hasMany(models.Product, { foreignKey: 'categoryId', as: 'products' });
  };

  return Category;
};
