export default (sequelize, DataTypes) => sequelize.define('ContentPage', {
  id: { type: DataTypes.UUID, primaryKey: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  slug: { type: DataTypes.STRING(220), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.ENUM('draft', 'published', 'archived'), allowNull: false },
  metaTitle: { type: DataTypes.STRING(200), allowNull: true },
  metaDescription: { type: DataTypes.STRING(500), allowNull: true },
  publishedAt: { type: DataTypes.DATE, allowNull: true }
}, {
  tableName: 'content_pages',
  underscored: true,
  timestamps: true,
  paranoid: true
});
