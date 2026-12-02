export default (sequelize, DataTypes) => {
  const DesignProject = sequelize.define('DesignProject', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    productId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(160), allowNull: false },
    schemaVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    revision: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    documentJson: { type: DataTypes.JSONB, allowNull: false }
  }, {
    tableName: 'design_projects',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['user_id', 'updated_at'] }, { fields: ['product_id'] }]
  });

  DesignProject.associate = (models) => {
    DesignProject.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    DesignProject.belongsTo(models.Product, { foreignKey: 'productId', as: 'product' });
  };

  return DesignProject;
};
