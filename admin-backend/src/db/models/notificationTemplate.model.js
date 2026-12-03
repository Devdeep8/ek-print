export default (sequelize, DataTypes) => sequelize.define('NotificationTemplate', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  eventKey: { type: DataTypes.STRING(100), allowNull: false },
  channelType: {
    type: DataTypes.ENUM('email', 'sms', 'whatsapp', 'push'),
    allowNull: false,
    defaultValue: 'email'
  },
  name: { type: DataTypes.STRING(150), allowNull: false },
  subject: { type: DataTypes.STRING(300), allowNull: true },
  body: { type: DataTypes.TEXT, allowNull: false },
  variables: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
  providerTemplateId: { type: DataTypes.STRING(200), allowNull: true },
  channelConfig: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'notification_templates',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [{ unique: true, fields: ['event_key', 'channel_type'] }]
});
