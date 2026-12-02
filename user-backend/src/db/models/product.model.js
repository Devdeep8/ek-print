// src/db/models/product.model.js
export default (sequelize, DataTypes) => {
  const Product = sequelize.define('Product', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    categoryId: {
      type: DataTypes.UUID,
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
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    specJson: {
      // Free-form spec sheet (sizes, materials, artwork formats, applications)
      type: DataTypes.JSONB,
      allowNull: true
    },
    baseImage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    imagesJson: {
      type: DataTypes.JSONB,
      allowNull: true,
      defaultValue: []
    },
    artworkMethods: {
      // upload | design_assistance | design_online (editor lands in Sprint 6)
      type: DataTypes.ARRAY(DataTypes.STRING),
      allowNull: false,
      defaultValue: ['upload', 'design_assistance']
    },
    leadTimeDaysMin: {
      // Feeds the delivery estimate service (product lead time + pincode shipping days)
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 3
    },
    leadTimeDaysMax: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 7
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    ratingAvg: {
      // Maintained from moderated reviews (Sprint 5) — 0 until then
      type: DataTypes.DECIMAL(3, 2),
      allowNull: false,
      defaultValue: 0
    },
    ratingCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  }, {
    tableName: 'products',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['category_id'] },
      { fields: ['is_active'] },
      { fields: ['is_featured'] }
    ]
  });

  Product.associate = (models) => {
    Product.belongsTo(models.Category, { foreignKey: 'categoryId', as: 'category' });
    Product.hasMany(models.OptionGroup, { foreignKey: 'productId', as: 'optionGroups' });
    Product.hasMany(models.Variant, { foreignKey: 'productId', as: 'variants' });
    Product.hasMany(models.DesignProject, { foreignKey: 'productId', as: 'designProjects' });
  };

  return Product;
};
