// src/db/models/option.model.js
export default (sequelize, DataTypes) => {
  const Option = sequelize.define('Option', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    optionGroupId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    code: {
      // Machine code used in variant option combos (e.g. 'art_card', 'gsm_300')
      type: DataTypes.STRING,
      allowNull: false
    },
    label: {
      type: DataTypes.STRING,
      allowNull: false
    },
    priceDeltaPaise: {
      // Per-unit surcharge added on top of the variant tier price (integer paise)
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  }, {
    tableName: 'options',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['option_group_id'] },
      { unique: true, fields: ['option_group_id', 'code'] }
    ]
  });

  Option.associate = (models) => {
    Option.belongsTo(models.OptionGroup, { foreignKey: 'optionGroupId', as: 'optionGroup' });
  };

  return Option;
};
