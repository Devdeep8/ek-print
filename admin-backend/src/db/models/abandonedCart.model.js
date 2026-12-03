export default (sequelize, DataTypes) => {
  const AbandonedCart = sequelize.define('AbandonedCart', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true }, customerId: { type: DataTypes.UUID }, guestEmail: { type: DataTypes.STRING(255) }, guestPhone: { type: DataTypes.STRING(20) },
    cartData: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] }, subtotalPaise: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.ENUM('active', 'recovered', 'expired'), allowNull: false, defaultValue: 'active' }, lastActivityAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }, recoverySentAt: { type: DataTypes.DATE }
  }, { tableName: 'abandoned_carts', underscored: true, timestamps: true, paranoid: true });
  AbandonedCart.associate = (models) => { AbandonedCart.belongsTo(models.Customer, { foreignKey: 'customerId', as: 'customer' }); };
  return AbandonedCart;
};
