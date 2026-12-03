export default (sequelize, DataTypes) => {
  const Product = sequelize.define('Product', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false }, slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
    categoryId: { type: DataTypes.UUID, allowNull: false }, description: { type: DataTypes.TEXT, allowNull: true },
    specJson: { type: DataTypes.JSONB, allowNull: true }, baseImage: { type: DataTypes.STRING, allowNull: true }, imagesJson: { type: DataTypes.JSONB, allowNull: true, defaultValue: [] },
    artworkMethods: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: ['upload', 'design_assistance'] },
    leadTimeDaysMin: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 3 }, leadTimeDaysMax: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 7 },
    ratingAvg: { type: DataTypes.DECIMAL(3, 2), allowNull: false, defaultValue: 0 }, ratingCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }, isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, { tableName: 'products', underscored: true, timestamps: true });
  Product.associate = (models) => { Product.belongsTo(models.Category, { foreignKey: 'categoryId', as: 'category' }); };
  return Product;
};
