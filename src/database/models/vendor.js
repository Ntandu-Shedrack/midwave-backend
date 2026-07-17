import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class Vendor extends Model {
    static associate(models) {
      Vendor.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }

  Vendor.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    business_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    tin_number: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: {
        msg: 'TIN number already in use.'
      }
    },
    vrn_number: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: {
        msg: 'VRN number already in use.'
      }
    },
    business_license: {
      type: DataTypes.STRING,
      allowNull: true
    },
    contact_phone: {
      type: DataTypes.STRING,
      allowNull: false
    },
    contact_email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: {
          msg: 'Please provide a valid contact email.'
        }
      }
    },
    status: {
      type: DataTypes.ENUM('Pending', 'Approved', 'Rejected', 'Suspended'),
      allowNull: false,
      defaultValue: 'Pending'
    }
  }, {
    sequelize,
    modelName: 'Vendor',
    tableName: 'vendors',
    underscored: true,
    timestamps: true,
    paranoid: true
  });

  return Vendor;
};
