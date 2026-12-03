export default (sequelize, DataTypes) => sequelize.define('Enquiry', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  email: { type: DataTypes.STRING(255), allowNull: true },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  subject: { type: DataTypes.STRING(200), allowNull: true },
  message: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.ENUM('new', 'in_progress', 'resolved', 'closed'), allowNull: false, defaultValue: 'new' },
  assignedTo: { type: DataTypes.UUID, allowNull: true },
  adminNotes: { type: DataTypes.TEXT, allowNull: true }
}, {
  tableName: 'enquiries',
  underscored: true,
  timestamps: true,
  paranoid: true
});
