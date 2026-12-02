export default (sequelize, DataTypes) => {
  const DesignAsset = sequelize.define('DesignAsset', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    fileName: { type: DataTypes.STRING(255), allowNull: false },
    mimeType: { type: DataTypes.STRING(64), allowNull: false },
    byteSize: { type: DataTypes.INTEGER, allowNull: false },
    sha256: { type: DataTypes.STRING(64), allowNull: false },
    cloudinaryPublicId: { type: DataTypes.STRING(255), allowNull: true },
    url: { type: DataTypes.TEXT, allowNull: true },
    content: { type: DataTypes.BLOB, allowNull: true }
  }, {
    tableName: 'design_assets',
    underscored: true,
    timestamps: true,
    defaultScope: { attributes: { exclude: ['content'] } },
    indexes: [{ fields: ['user_id', 'created_at'] }]
  });

  DesignAsset.associate = (models) => {
    DesignAsset.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return DesignAsset;
};
