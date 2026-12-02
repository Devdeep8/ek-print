// src/db/models/priceTier.model.js
export default (sequelize, DataTypes) => {
  const PriceTier = sequelize.define('PriceTier', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    variantId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    minQty: {
      // Tier applies from this quantity upwards (bulk discount breakpoints)
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1
      }
    },
    pricePaise: {
      // Per-unit price from minQty up — REPLACES the variant base price
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    tableName: 'price_tiers',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['variant_id'] },
      { unique: true, fields: ['variant_id', 'min_qty'] }
    ]
  });

  PriceTier.associate = (models) => {
    PriceTier.belongsTo(models.Variant, { foreignKey: 'variantId', as: 'variant' });
  };

  return PriceTier;
};
