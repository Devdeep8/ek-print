// src/db/models/optionGroup.model.js
export default (sequelize, DataTypes) => {
  const OptionGroup = sequelize.define('OptionGroup', {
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
    code: {
      // size | paper | gsm | printing | sides | finish | lamination | corners | …
      type: DataTypes.STRING,
      allowNull: false
    },
    label: {
      type: DataTypes.STRING,
      allowNull: false
    },
    inputType: {
      // select renders options as pills; text/number renders a custom input
      // (e.g. custom size in mm) alongside/instead of preset options
      type: DataTypes.ENUM('select', 'text', 'number'),
      allowNull: false,
      defaultValue: 'select'
    },
    inputUnit: {
      // Unit for text/number inputs — mm / cm / in
      type: DataTypes.ENUM('mm', 'cm', 'in'),
      allowNull: true
    },
    isRequired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  }, {
    tableName: 'option_groups',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['product_id'] },
      { unique: true, fields: ['product_id', 'code'] }
    ]
  });

  OptionGroup.associate = (models) => {
    OptionGroup.belongsTo(models.Product, { foreignKey: 'productId', as: 'product' });
    OptionGroup.hasMany(models.Option, { foreignKey: 'optionGroupId', as: 'options' });
  };

  return OptionGroup;
};
