import mongoose from "mongoose";
import Customer from "../models/customers.js";
import Order from "../models/orders.js";
import Product from "../models/products.js";

const allowedStatuses = ["Processing", "Shipped", "Out for delivery", "Delivered", "Cancelled"];
const finalStatuses = ["Delivered", "Cancelled"];
const orderPopulation = [
  { path: "customer", select: "fullName email" },
  { path: "product", select: "name price" },
  { path: "items.product", select: "name price imageUrl" },
  { path: "buyer", select: "fullName email" },
  { path: "owner", select: "storeName" },
];

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

function getInventoryLines(order) {
  if (order.items?.length) {
    return order.items.map((item) => ({
      product: item.product,
      quantity: item.quantity,
    }));
  }
  if (order.product && order.quantity) {
    return [{ product: order.product, quantity: order.quantity }];
  }
  return [];
}

async function restoreInventory(lines) {
  const results = await Promise.all(
    lines.map(({ product, quantity }) =>
      Product.updateOne({ _id: product }, { $inc: { stock: quantity } })
    )
  );
  if (results.some((result) => result.matchedCount !== 1)) {
    throw new Error("An order product was not found during inventory restoration.");
  }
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
    const query = req.user.role === "Customer"
      ? { buyer: req.user._id }
      : { owner: req.user._id };
    const orders = await Order.find(query)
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
    const query = req.user.role === "Customer"
      ? { _id: req.params.id, buyer: req.user._id }
      : { _id: req.params.id, owner: req.user._id };
    const order = await Order.findOne(query).populate(orderPopulation);
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json(order);
  } catch (error) {
    next(error);
  }
}

export async function confirmOrderDelivery(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        buyer: req.user._id,
        status: "Out for delivery",
      },
      { status: "Delivered" },
      { new: true, runValidators: true }
    ).populate(orderPopulation);
    if (order) return res.json(order);

    const ownedOrder = await Order.exists({
      _id: req.params.id,
      buyer: req.user._id,
    });
    if (!ownedOrder) return res.status(404).json({ message: "Order not found." });
    return res.status(409).json({
      message: "You can confirm delivery only when an order is out for delivery.",
    });
  } catch (error) {
    next(error);
  }
}

export async function createOrder(req, res, next) {
  if (req.user.role === "Customer") {
    return createCustomerOrders(req, res, next);
  }

  try {
    const values = await validateOrderInput(req, req.body, res);
    if (!values) return;

    const inventoryReserved = values.status !== "Cancelled";
    if (inventoryReserved) {
      const reservedProduct = await Product.findOneAndUpdate(
        {
          _id: values.product,
          owner: req.user._id,
          stock: { $gte: values.quantity },
        },
        { $inc: { stock: -values.quantity } },
        { new: true }
      );
      if (!reservedProduct) {
        return res.status(409).json({
          message: "The product does not have enough stock for this order.",
        });
      }
    }

    let order;
    try {
      order = await Order.create({
        ...values,
        owner: req.user._id,
        inventoryTracked: true,
        inventoryReserved,
      });
    } catch (error) {
      if (inventoryReserved) {
        try {
          await restoreInventory([{ product: values.product, quantity: values.quantity }]);
        } catch (restoreError) {
          return next(new AggregateError([error, restoreError], "Order creation rollback failed."));
        }
      }
      throw error;
    }
    res.status(201).json(await order.populate(orderPopulation));
  } catch (error) {
    next(error);
  }
}

async function createCustomerOrders(req, res, next) {
  const { items } = req.body ?? {};
  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > 50 ||
    items.some(
      (item) =>
        !item ||
        invalidId(item.product) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
    )
  ) {
    return res.status(400).json({
      message: "Add between 1 and 50 valid products with quantities from 1 to 100.",
    });
  }

  const quantities = new Map();
  for (const item of items) {
    const key = item.product.toString();
    quantities.set(key, (quantities.get(key) || 0) + item.quantity);
  }
  const productIds = [...quantities.keys()];
  if ([...quantities.values()].some((quantity) => quantity > 100)) {
    return res.status(400).json({ message: "A product quantity cannot exceed 100." });
  }

  try {
    const products = await Product.find({
      _id: { $in: productIds },
      stock: { $gt: 0 },
    }).select("+owner name price stock");
    if (products.length !== productIds.length) {
      return res.status(409).json({
        message: "One or more products are unavailable. Refresh the catalog and try again.",
      });
    }

    const productById = new Map(products.map((product) => [product.id, product]));
    for (const [productId, quantity] of quantities) {
      if (productById.get(productId).stock < quantity) {
        return res.status(409).json({
          message: `${productById.get(productId).name} does not have enough stock.`,
        });
      }
    }

    const groupedItems = new Map();
    for (const [productId, quantity] of quantities) {
      const product = productById.get(productId);
      const sellerId = product.owner.toString();
      const sellerItems = groupedItems.get(sellerId) || [];
      sellerItems.push({ product, quantity });
      groupedItems.set(sellerId, sellerItems);
    }

    const reservedProducts = [];
    const createdOrders = [];
    try {
      for (const [sellerId, sellerItems] of groupedItems) {
        const orderItems = [];
        for (const { product, quantity } of sellerItems) {
          const reserved = await Product.findOneAndUpdate(
            { _id: product._id, stock: { $gte: quantity } },
            { $inc: { stock: -quantity } },
            { new: true }
          );
          if (!reserved) {
            const error = new Error(`${product.name} no longer has enough stock.`);
            error.status = 409;
            throw error;
          }
          reservedProducts.push({ productId: product._id, quantity });
          orderItems.push({
            product: product._id,
            quantity,
            unitPrice: product.price,
          });
        }

        const total = Math.round(
          orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100
        ) / 100;
        const order = await Order.create({
          owner: sellerId,
          buyer: req.user._id,
          items: orderItems,
          total,
          inventoryTracked: true,
          inventoryReserved: true,
        });
        createdOrders.push(order);
      }
    } catch (error) {
      const cleanupResults = await Promise.allSettled([
        Order.deleteMany({ _id: { $in: createdOrders.map((order) => order._id) } }),
        ...reservedProducts.map(({ productId, quantity }) =>
          Product.updateOne({ _id: productId }, { $inc: { stock: quantity } })
        ),
      ]);
      const cleanupErrors = cleanupResults
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason);
      if (cleanupErrors.length) {
        return next(new AggregateError([error, ...cleanupErrors], "Order rollback failed."));
      }
      if (error.status === 409) {
        return res.status(409).json({ message: error.message });
      }
      throw error;
    }

    const orders = await Order.find({ _id: { $in: createdOrders.map((order) => order._id) } })
      .populate(orderPopulation)
      .sort({ createdAt: -1 });
    res.status(201).json(orders);
  } catch (error) {
    next(error);
  }
}

export async function updateOrder(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (body.status !== undefined && body.customer === undefined &&
      body.product === undefined && body.quantity === undefined) {
      if (!allowedStatuses.includes(body.status)) {
        return res.status(400).json({ message: "Invalid order status." });
      }
      const currentOrder = await Order.findOne({
        _id: req.params.id,
        owner: req.user._id,
      });
      if (!currentOrder) return res.status(404).json({ message: "Order not found." });
      if (finalStatuses.includes(currentOrder.status)) {
        return res.status(409).json({ message: "Delivered or cancelled orders cannot be changed." });
      }
      const inventoryManaged =
        currentOrder.inventoryTracked ||
        currentOrder.inventoryReserved ||
        currentOrder.items.length > 0;

      if (
        inventoryManaged &&
        currentOrder.inventoryReserved &&
        body.status === "Cancelled" &&
        currentOrder.status !== "Cancelled"
      ) {
        const cancelledOrder = await Order.findOneAndUpdate(
          {
            _id: req.params.id,
            owner: req.user._id,
            inventoryReserved: true,
            status: { $ne: "Cancelled" },
          },
          { status: "Cancelled", inventoryReserved: false },
          { new: true, runValidators: true }
        );
        if (!cancelledOrder) {
          return res.status(409).json({ message: "This order status was changed by another request." });
        }

        try {
          await restoreInventory(getInventoryLines(cancelledOrder));
        } catch (error) {
          return next(new AggregateError([error], "Could not return cancelled order stock to inventory."));
        }

        return res.json(await cancelledOrder.populate(orderPopulation));
      }

      const order = await Order.findOneAndUpdate(
        { _id: req.params.id, owner: req.user._id },
        { status: body.status },
        { new: true, runValidators: true }
      ).populate(orderPopulation);
      if (!order) return res.status(404).json({ message: "Order not found." });
      return res.json(order);
    }

    const existingOrder = await Order.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!existingOrder) return res.status(404).json({ message: "Order not found." });
    if (finalStatuses.includes(existingOrder.status)) {
      return res.status(409).json({ message: "Delivered or cancelled orders cannot be changed." });
    }
    if (existingOrder.inventoryTracked) {
      return res.status(409).json({
        message: "Products and quantities on inventory-tracked orders cannot be changed.",
      });
    }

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
    const order = await Order.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!order) return res.status(404).json({ message: "Order not found." });
    if (finalStatuses.includes(order.status)) {
      return res.status(409).json({ message: "Delivered or cancelled orders cannot be deleted." });
    }
    if (order.inventoryReserved) {
      return res.status(409).json({
        message: "Cancel this order to return its stock before deleting it.",
      });
    }
    await Order.deleteOne({ _id: order._id, owner: req.user._id });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
