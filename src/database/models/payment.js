import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class Payment extends Model {
    static associate(models) {
      Payment.belongsTo(models.Order, { foreignKey: 'order_id', as: 'order' });
      Payment.hasOne(models.MobileMoneyTransaction, { foreignKey: 'payment_id', as: 'mobileMoneyTransaction' });
    }
  }

  Payment.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    order_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id'
      }
    },
    payment_method: {
      type: DataTypes.STRING,
      allowNull: false
    },
    transaction_reference: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    status: {
      type: DataTypes.ENUM('Pending', 'Completed', 'Failed', 'Refunded'),
      allowNull: false,
      defaultValue: 'Pending'
    },
    paid_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    gateway_response: {
      type: DataTypes.JSONB,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Payment',
    tableName: 'payments',
    underscored: true,
    timestamps: true,
    paranoid: true
  });

  return Payment;
};
