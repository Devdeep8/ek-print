export default (sequelize, DataTypes) => sequelize.define('Banner', {
  id: { type: DataTypes.UUID, primaryKey: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  subtitle: { type: DataTypes.STRING(300), allowNull: true },
  content: { type: DataTypes.TEXT, allowNull: true },
  imageUrl: { type: DataTypes.STRING(2048), allowNull: false },
  mobileImageUrl: { type: DataTypes.STRING(2048), allowNull: true },
  linkUrl: { type: DataTypes.STRING(2048), allowNull: true },
  placement: { type: DataTypes.STRING(50), allowNull: false },
  sortOrder: { type: DataTypes.INTEGER, allowNull: false },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false },
  startsAt: { type: DataTypes.DATE, allowNull: true },
  endsAt: { type: DataTypes.DATE, allowNull: true }
}, {
  tableName: 'banners',
  underscored: true,
  timestamps: true,
  paranoid: true
});
