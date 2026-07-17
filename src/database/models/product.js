import { Model } from 'sequelize';
import slugify from '../../utils/slugify.js';

export default (sequelize, DataTypes) => {
  class Product extends Model {
    static associate(models) {
      Product.belongsTo(models.Vendor, { foreignKey: 'vendor_id', as: 'vendor' });
      Product.belongsTo(models.Category, { foreignKey: 'category_id', as: 'category' });
      Product.belongsTo(models.Brand, { foreignKey: 'brand_id', as: 'brand' });
      Product.hasMany(models.ProductImage, { foreignKey: 'product_id', as: 'images' });
      Product.hasMany(models.ProductVariant, { foreignKey: 'product_id', as: 'variants' });
      Product.hasOne(models.Inventory, { foreignKey: 'product_id', as: 'inventory' });
      Product.hasMany(models.CartItem, { foreignKey: 'product_id', as: 'cartItems' });
      Product.hasMany(models.OrderItem, { foreignKey: 'product_id', as: 'orderItems' });
    }
  }

  Product.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    vendor_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'vendors',
        key: 'id'
      }
    },
    category_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'categories',
        key: 'id'
      }
    },
    brand_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'brands',
        key: 'id'
      }
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: {
        msg: 'Product slug already in use.'
      }
    },
    sku: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: {
        msg: 'Product SKU already in use.'
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    short_description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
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
    cost_price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    weight: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    status: {
      type: DataTypes.ENUM('Draft', 'Active', 'Archived'),
      allowNull: false,
      defaultValue: 'Draft'
    },
    featured: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
  }, {
    sequelize,
    modelName: 'Product',
    tableName: 'products',
    underscored: true,
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeValidate: (product) => {
        if (product.name && !product.slug) {
          product.slug = slugify(product.name);
        }
      },
      beforeUpdate: (product) => {
        if (product.changed('name')) {
          product.slug = slugify(product.name);
        }
      }
    }
  });

  return Product;
};
