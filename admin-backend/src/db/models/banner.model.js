export default (sequelize, DataTypes) => sequelize.define('Banner', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true }, title: { type: DataTypes.STRING(200), allowNull: false }, subtitle: { type: DataTypes.STRING(300) },
  content: { type: DataTypes.TEXT, allowNull: true },
  imageUrl: { type: DataTypes.STRING(2048), allowNull: false }, mobileImageUrl: { type: DataTypes.STRING(2048) }, linkUrl: { type: DataTypes.STRING(2048) },
  placement: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'home' }, sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }, startsAt: { type: DataTypes.DATE }, endsAt: { type: DataTypes.DATE }
}, { tableName: 'banners', underscored: true, timestamps: true, paranoid: true });
