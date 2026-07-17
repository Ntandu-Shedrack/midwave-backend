import { Model } from 'sequelize';
import slugify from '../../utils/slugify.js';

export default (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      Category.belongsTo(models.Category, { foreignKey: 'parent_id', as: 'parent' });
      Category.hasMany(models.Category, { foreignKey: 'parent_id', as: 'children' });
      Category.hasMany(models.Product, { foreignKey: 'category_id', as: 'products' });
    }
  }

  Category.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    parent_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'categories',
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
        msg: 'Category slug already in use.'
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    image_url: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Category',
    tableName: 'categories',
    underscored: true,
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeValidate: (category) => {
        if (category.name && !category.slug) {
          category.slug = slugify(category.name);
        }
      },
      beforeUpdate: (category) => {
        if (category.changed('name')) {
          category.slug = slugify(category.name);
        }
      }
    }
  });

  return Category;
};
