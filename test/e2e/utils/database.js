// Acceso directo a MongoDB para preparar el estado de cada prueba (arrange) y
// verificar persistencia (assert). Reutiliza los modelos reales del backend.
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const env = require("./env");
const { loadData } = require("./data-loader");
const User = require("../../../src/models/User");
const Category = require("../../../src/models/Category");
const Product = require("../../../src/models/Product");
const Order = require("../../../src/models/Order");
const Cart = require("../../../src/models/Cart");

const slugify = (value) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

async function connect() {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(env.mongoUri, { dbName: env.dbName, serverSelectionTimeoutMS: 10_000 });
  if (mongoose.connection.db.databaseName !== env.dbName) {
    throw new Error(`Conexión inesperada a "${mongoose.connection.db.databaseName}"`);
  }
}

async function disconnect() {
  await mongoose.disconnect();
}

async function dropDatabase() {
  if (mongoose.connection.db?.databaseName === env.dbName) {
    await mongoose.connection.dropDatabase();
  }
}

/**
 * Reinicia la base con el conjunto de datos de seed.json y devuelve los
 * documentos creados indexados por clave para usarlos en las pruebas.
 */
async function resetDatabase() {
  const seed = loadData("seed");
  await Promise.all([
    Cart.deleteMany({}),
    Order.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  const users = {};
  for (const [key, user] of Object.entries(seed.users)) {
    const document = await User.create({
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      password: await bcrypt.hash(user.password, 4),
    });
    users[key] = { ...user, _id: document._id, id: String(document._id) };
  }

  const categories = {};
  for (const category of seed.categories) {
    const document = await Category.create({ ...category, slug: slugify(category.nombre) });
    categories[category.nombre] = document;
  }

  const products = {};
  for (const product of seed.products) {
    const document = await Product.create({
      ...product,
      categoriaRef: categories[product.categoria]?._id,
    });
    products[product.nombre] = document;
  }

  for (const order of seed.orders) {
    const owner = users[order.usuario];
    await Order.create({
      ...order,
      usuario: owner._id,
      cliente: owner.nombre,
      correo: owner.correo,
      total: order.productos.reduce((sum, item) => sum + item.precio * item.cantidad, 0),
    });
  }

  return { users, categories, products, seed };
}

/** Deja el carrito persistente de un usuario con las líneas indicadas. */
async function setCart(user, lines) {
  const items = [];
  for (const line of lines) {
    const product = await Product.findOne({ nombre: line.nombre });
    if (!product) throw new Error(`Producto de prueba inexistente: ${line.nombre}`);
    items.push({ producto: product._id, cantidad: line.cantidad });
  }
  await Cart.findOneAndUpdate({ usuario: user._id }, { items }, { upsert: true });
}

async function getCartLines(user) {
  const cart = await Cart.findOne({ usuario: user._id }).populate("items.producto");
  return (cart?.items || []).map((item) => ({
    nombre: item.producto?.nombre,
    cantidad: item.cantidad,
  }));
}

const findProduct = (nombre) => Product.findOne({ nombre }).lean();
const findOrders = (user) => Order.find({ usuario: user._id }).sort({ fecha: -1 }).lean();
const findOrderByNumber = (numero) => Order.findOne({ numero }).lean();
const findUserByEmail = (correo) => User.findOne({ correo }).lean();
const findCategory = (nombre) => Category.findOne({ nombre }).lean();
const setStock = (nombre, stock) => Product.updateOne({ nombre }, { stock });

module.exports = {
  connect,
  disconnect,
  dropDatabase,
  resetDatabase,
  setCart,
  getCartLines,
  findProduct,
  findOrders,
  findOrderByNumber,
  findUserByEmail,
  findCategory,
  setStock,
};
