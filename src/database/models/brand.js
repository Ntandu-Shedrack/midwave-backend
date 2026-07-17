import { Model } from 'sequelize';
import slugify from '../../utils/slugify.js';

export default (sequelize, DataTypes) => {
  class Brand extends Model {
    static associate(models) {
      Brand.hasMany(models.Product, { foreignKey: 'brand_id', as: 'products' });
    }
  }

  Brand.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
        msg: 'Brand slug already in use.'
      }
    },
    logo: {
      type: DataTypes.STRING,
      allowNull: true
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Brand',
    tableName: 'brands',
    underscored: true,
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeValidate: (brand) => {
        if (brand.name && !brand.slug) {
          brand.slug = slugify(brand.name);
        }
      },
      beforeUpdate: (brand) => {
        if (brand.changed('name')) {
          brand.slug = slugify(brand.name);
        }
      }
    }
  });

  return Brand;
};
