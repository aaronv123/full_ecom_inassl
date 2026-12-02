import mongoose from "mongoose";
import Customer from "../models/customers.js";
import Order from "../models/orders.js";
import Product from "../models/products.js";

const allowedStatuses = ["Processing", "Shipped", "Delivered", "Cancelled"];
const orderPopulation = [
  { path: "customer", select: "fullName email" },
  { path: "product", select: "name price" },
];

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

async function validateOrderInput(req, body, res) {
  const { customer, product, quantity, status } = body ?? {};
  if (
    invalidId(customer) ||
    invalidId(product) ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    res.status(400).json({
      message: "A valid customer, product, and positive whole-number quantity are required.",
    });
    return null;
  }
  if (status !== undefined && !allowedStatuses.includes(status)) {
    res.status(400).json({ message: "Invalid order status." });
    return null;
  }

  const [customerRecord, productRecord] = await Promise.all([
    Customer.findOne({ _id: customer, owner: req.user._id }),
    Product.findOne({ _id: product, owner: req.user._id }),
  ]);
  if (!customerRecord) {
    res.status(400).json({ message: "Customer not found." });
    return null;
  }
  if (!productRecord) {
    res.status(400).json({ message: "Product not found." });
    return null;
  }

  return {
    customer,
    product,
    quantity,
    total: Math.round(productRecord.price * quantity * 100) / 100,
    ...(status === undefined ? {} : { status }),
  };
}

export async function listOrders(req, res, next) {
  try {
    const orders = await Order.find({ owner: req.user._id })
      .populate(orderPopulation)
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
}

export async function getOrder(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  try {
    const order = await Order.findOne({
      _id: req.params.id,
      owner: req.user._id,
    }).populate(orderPopulation);
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json(order);
  } catch (error) {
    next(error);
  }
}

export async function createOrder(req, res, next) {
  try {
    const values = await validateOrderInput(req, req.body, res);
    if (!values) return;

    const order = await Order.create({ ...values, owner: req.user._id });
    res.status(201).json(await order.populate(orderPopulation));
  } catch (error) {
    next(error);
  }
}

export async function updateOrder(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  try {
    const values = await validateOrderInput(req, req.body, res);
    if (!values) return;

    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      values,
      { new: true, runValidators: true }
    ).populate(orderPopulation);
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json(order);
  } catch (error) {
    next(error);
  }
}

export async function deleteOrder(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  try {
    const order = await Order.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
