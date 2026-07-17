import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class MobileMoneyTransaction extends Model {
    static associate(models) {
      MobileMoneyTransaction.belongsTo(models.Payment, { foreignKey: 'payment_id', as: 'payment' });
    }
  }

  MobileMoneyTransaction.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    payment_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'payments',
        key: 'id'
      }
    },
    provider: {
      type: DataTypes.ENUM('M-Pesa', 'Tigo Pesa', 'Airtel Money', 'HaloPesa'),
      allowNull: false
    },
    phone_number: {
      type: DataTypes.STRING,
      allowNull: false
    },
    transaction_id: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    reference_number: {
      type: DataTypes.STRING,
      allowNull: true
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    status: {
      type: DataTypes.ENUM('Pending', 'Completed', 'Failed'),
      allowNull: false,
      defaultValue: 'Pending'
    },
    raw_response: {
      type: DataTypes.JSONB,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'MobileMoneyTransaction',
    tableName: 'mobile_money_transactions',
    underscored: true,
    timestamps: true
  });

  return MobileMoneyTransaction;
};
