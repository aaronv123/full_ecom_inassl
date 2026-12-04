import mongoose from "mongoose";
import Customer from "../models/customers.js";
import Order from "../models/orders.js";

const customerFields = ["fullName", "email", "phone"];

function pickCustomerFields(body) {
  const source = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  return Object.fromEntries(
    customerFields
      .filter((field) => source[field] !== undefined)
      .map((field) => [field, source[field]])
  );
}

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

export async function listCustomers(req, res, next) {
  try {
    const [customers, buyerOrders] = await Promise.all([
      Customer.find({ owner: req.user._id }).sort({ createdAt: -1 }),
      Order.find({ owner: req.user._id, buyer: { $ne: null } })
        .select("buyer")
        .populate("buyer", "fullName email createdAt"),
    ]);

    const customerEmails = new Set(
      customers.map((customer) => customer.email.toLowerCase())
    );
    const buyersByEmail = new Map();
    for (const order of buyerOrders) {
      const buyer = order.buyer;
      if (!buyer) continue;

      const email = buyer.email.toLowerCase();
      if (customerEmails.has(email) || buyersByEmail.has(email)) continue;
      buyersByEmail.set(email, {
        _id: buyer._id,
        fullName: buyer.fullName,
        email,
        phone: "",
        createdAt: buyer.createdAt,
        isAccountCustomer: true,
      });
    }

    res.json([
      ...customers,
      ...buyersByEmail.values(),
    ].sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt)));
  } catch (error) {
    next(error);
  }
}

export async function getCustomer(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid customer ID." });
  }

  try {
    const customer = await Customer.findOne({ _id: req.params.id, owner: req.user._id });
    if (!customer) return res.status(404).json({ message: "Customer not found." });
    res.json(customer);
  } catch (error) {
    next(error);
  }
}

export async function createCustomer(req, res, next) {
  try {
    const customer = await Customer.create({
      ...pickCustomerFields(req.body),
      owner: req.user._id,
    });
    res.status(201).json(customer);
  } catch (error) {
    next(error);
  }
}

export async function updateCustomer(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid customer ID." });
  }

  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      pickCustomerFields(req.body),
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ message: "Customer not found." });
    res.json(customer);
  } catch (error) {
    next(error);
  }
}

export async function deleteCustomer(req, res, next) {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid customer ID." });
  }

  try {
    if (await Order.exists({ customer: req.params.id, owner: req.user._id })) {
      return res.status(409).json({
        message: "This customer has orders and cannot be deleted.",
      });
    }

    const customer = await Customer.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!customer) return res.status(404).json({ message: "Customer not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
