export default (sequelize, DataTypes) => {
  const Enquiry = sequelize.define('Enquiry', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true }, name: { type: DataTypes.STRING(150), allowNull: false }, email: { type: DataTypes.STRING(255) }, phone: { type: DataTypes.STRING(20), allowNull: false },
    subject: { type: DataTypes.STRING(200) }, message: { type: DataTypes.TEXT, allowNull: false }, status: { type: DataTypes.ENUM('new', 'in_progress', 'resolved', 'closed'), allowNull: false, defaultValue: 'new' },
    assignedTo: { type: DataTypes.UUID }, adminNotes: { type: DataTypes.TEXT }
  }, { tableName: 'enquiries', underscored: true, timestamps: true, paranoid: true });
  Enquiry.associate = (models) => { Enquiry.belongsTo(models.AdminUser, { foreignKey: 'assignedTo', as: 'assignee' }); };
  return Enquiry;
};
