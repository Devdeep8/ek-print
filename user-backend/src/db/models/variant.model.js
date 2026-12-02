// src/db/models/variant.model.js
export default (sequelize, DataTypes) => {
  const Variant = sequelize.define('Variant', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    sku: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    optionComboJson: {
      // Group code → option code map, e.g. { "size": "standard", "paper": "art_card" }
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {}
    },
    optionComboHash: {
      // Deterministic hash of optionComboJson — unique per product so the same
      // combination can never be seeded/created twice
      type: DataTypes.STRING(64),
      allowNull: false
    },
    pricePaise: {
      // Per-unit base price for quantities below the first tier (integer paise)
      type: DataTypes.INTEGER,
      allowNull: false
    },
    compareAtPaise: {
      // Optional strike-through price (integer paise, per unit)
      type: DataTypes.INTEGER,
      allowNull: true
    },
    weightGrams: {
      // Per-unit shipping weight
      type: DataTypes.INTEGER,
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    stockStatus: {
      // in_stock = shipped off the shelf; made_to_order = printed on demand
      type: DataTypes.ENUM('in_stock', 'made_to_order'),
      allowNull: false,
      defaultValue: 'made_to_order'
    }
  }, {
    tableName: 'variants',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['product_id'] },
      { unique: true, fields: ['product_id', 'option_combo_hash'] }
    ]
  });

  Variant.associate = (models) => {
    Variant.belongsTo(models.Product, { foreignKey: 'productId', as: 'product' });
    Variant.hasMany(models.PriceTier, { foreignKey: 'variantId', as: 'priceTiers' });
  };

  return Variant;
};
