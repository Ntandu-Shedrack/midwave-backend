import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class ProductVariant extends Model {
    static associate(models) {
      ProductVariant.belongsTo(models.Product, { foreignKey: 'product_id', as: 'product' });
      ProductVariant.hasOne(models.Inventory, { foreignKey: 'variant_id', as: 'inventory' });
      ProductVariant.hasMany(models.CartItem, { foreignKey: 'variant_id', as: 'cartItems' });
      ProductVariant.hasMany(models.OrderItem, { foreignKey: 'variant_id', as: 'orderItems' });
    }
  }

  ProductVariant.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    product_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id'
      }
    },
    sku: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: {
        msg: 'Variant SKU already in use.'
      }
    },
    color: {
      type: DataTypes.STRING,
      allowNull: true
    },
    size: {
      type: DataTypes.STRING,
      allowNull: true
    },
    price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    sale_price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    stock_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  }, {
    sequelize,
    modelName: 'ProductVariant',
    tableName: 'product_variants',
    underscored: true,
    timestamps: true,
    paranoid: true
  });

  return ProductVariant;
};
