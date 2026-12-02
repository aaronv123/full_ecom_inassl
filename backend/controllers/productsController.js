import mongoose from "mongoose";
import Order from "../models/orders.js";
import Product from "../models/products.js";

const productFields = ["name", "description", "price", "category", "imageUrl", "stock"];

function pickProductFields(body) {
  const source = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  return Object.fromEntries(
    productFields
      .filter((field) => source[field] !== undefined)
      .map((field) => [field, source[field]])
  );
}

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

export async function listProducts(req, res, next) {
  try {
    const products = await Product.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    next(error);
  }
}

export async function getProduct(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid product ID." });
  }

  try {
    const product = await Product.findOne({ _id: req.params.id, owner: req.user._id });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json(product);
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const product = await Product.create({
      ...pickProductFields(req.body),
      owner: req.user._id,
    });
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid product ID." });
  }

  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      pickProductFields(req.body),
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json(product);
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid product ID." });
  }

  try {
    if (await Order.exists({ product: req.params.id, owner: req.user._id })) {
      return res.status(409).json({
        message: "This product has orders and cannot be deleted.",
      });
    }

    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
