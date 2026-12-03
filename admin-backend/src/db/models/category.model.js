export default (sequelize, DataTypes) => {
  const Category = sequelize.define('Category', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    slug: { type: DataTypes.STRING(180), allowNull: false, unique: true },
    family: { type: DataTypes.ENUM('corporate_stationery','marketing_materials','corporate_identity','packaging','labels_stickers','custom_printing','photo_personalization'), allowNull: false },
    imageUrl: { type: DataTypes.STRING(2048) },
    parentId: { type: DataTypes.UUID, allowNull: true },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, { tableName: 'categories', underscored: true, timestamps: true });
  Category.associate = (models) => { Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' }); Category.hasMany(Category, { foreignKey: 'parentId', as: 'children' }); Category.hasMany(models.Product, { foreignKey: 'categoryId', as: 'products' }); };
  return Category;
};
