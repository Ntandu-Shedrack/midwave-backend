import { Model } from 'sequelize';

export default (sequelize, DataTypes) => {
  class Inventory extends Model {
    static associate(models) {
      Inventory.belongsTo(models.Product, { foreignKey: 'product_id', as: 'product' });
      Inventory.belongsTo(models.ProductVariant, { foreignKey: 'variant_id', as: 'variant' });
    }
  }

  Inventory.init({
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
    variant_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'product_variants',
        key: 'id'
      }
    },
    quantity_available: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0
      }
    },
    reorder_level: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10,
      validate: {
        min: 0
      }
    },
    last_stock_update: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    sequelize,
    modelName: 'Inventory',
    tableName: 'inventories',
    underscored: true,
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeSave: (inventory) => {
        if (inventory.changed('quantity_available')) {
          inventory.last_stock_update = new Date();
        }
      }
    }
  });

  return Inventory;
};
