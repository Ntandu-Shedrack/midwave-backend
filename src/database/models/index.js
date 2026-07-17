import { Sequelize } from 'sequelize';
import dbConfig from '../../config/db.js';
import UserDefine from './user.js';
import AddressDefine from './address.js';
import VendorDefine from './vendor.js';
import CategoryDefine from './category.js';
import BrandDefine from './brand.js';
import ProductDefine from './product.js';
import ProductImageDefine from './productImage.js';
import ProductVariantDefine from './productVariant.js';
import InventoryDefine from './inventory.js';
import CartDefine from './cart.js';
import CartItemDefine from './cartItem.js';
import OrderDefine from './order.js';
import OrderItemDefine from './orderItem.js';
import PaymentDefine from './payment.js';
import MobileMoneyTransactionDefine from './mobileMoneyTransaction.js';

const env = process.env.NODE_ENV || 'development';
const config = dbConfig[env];

const sequelize = new Sequelize(
  config.database,
  config.username,
  config.password,
  config
);

const db = {};

db.User = UserDefine(sequelize, Sequelize.DataTypes);
db.Address = AddressDefine(sequelize, Sequelize.DataTypes);
db.Vendor = VendorDefine(sequelize, Sequelize.DataTypes);
db.Category = CategoryDefine(sequelize, Sequelize.DataTypes);
db.Brand = BrandDefine(sequelize, Sequelize.DataTypes);
db.Product = ProductDefine(sequelize, Sequelize.DataTypes);
db.ProductImage = ProductImageDefine(sequelize, Sequelize.DataTypes);
db.ProductVariant = ProductVariantDefine(sequelize, Sequelize.DataTypes);
db.Inventory = InventoryDefine(sequelize, Sequelize.DataTypes);
db.Cart = CartDefine(sequelize, Sequelize.DataTypes);
db.CartItem = CartItemDefine(sequelize, Sequelize.DataTypes);
db.Order = OrderDefine(sequelize, Sequelize.DataTypes);
db.OrderItem = OrderItemDefine(sequelize, Sequelize.DataTypes);
db.Payment = PaymentDefine(sequelize, Sequelize.DataTypes);
db.MobileMoneyTransaction = MobileMoneyTransactionDefine(sequelize, Sequelize.DataTypes);

Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

export default db;
export { sequelize };
