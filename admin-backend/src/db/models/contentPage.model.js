export default (sequelize, DataTypes) => sequelize.define('ContentPage', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true }, title: { type: DataTypes.STRING(200), allowNull: false }, slug: { type: DataTypes.STRING(220), allowNull: false, unique: true }, content: { type: DataTypes.TEXT },
  status: { type: DataTypes.ENUM('draft', 'published', 'archived'), allowNull: false, defaultValue: 'draft' }, metaTitle: { type: DataTypes.STRING(200) }, metaDescription: { type: DataTypes.STRING(500) }, publishedAt: { type: DataTypes.DATE }
}, { tableName: 'content_pages', underscored: true, timestamps: true, paranoid: true });
