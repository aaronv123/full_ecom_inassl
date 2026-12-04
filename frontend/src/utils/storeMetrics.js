export const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function getMonthRange(date = new Date()) {
  return {
    start: new Date(date.getFullYear(), date.getMonth(), 1),
    end: new Date(date.getFullYear(), date.getMonth() + 1, 1),
    previousStart: new Date(date.getFullYear(), date.getMonth() - 1, 1),
  };
}

export function ordersBetween(orders, start, end) {
  return orders.filter((order) => {
    const createdAt = new Date(order.createdAt);
    return createdAt >= start && createdAt < end;
  });
}

export function revenueForOrders(orders) {
  return orders.reduce(
    (total, order) => total + (order.status === "Cancelled" ? 0 : order.total),
    0
  );
}

export function getMonthRevenueBuckets(orders, date = new Date()) {
  const { start, end } = getMonthRange(date);
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const daysPerBucket = Math.ceil(daysInMonth / 4);
  const monthOrders = ordersBetween(orders, start, end);

  return Array.from({ length: 4 }, (_, index) => {
    const firstDay = index * daysPerBucket + 1;
    const lastDay = Math.min(daysInMonth, firstDay + daysPerBucket - 1);
    const bucketStart = new Date(date.getFullYear(), date.getMonth(), firstDay);
    const bucketEnd = new Date(date.getFullYear(), date.getMonth(), lastDay + 1);
    const bucketOrders = ordersBetween(monthOrders, bucketStart, bucketEnd);

    return {
      label: `Days ${firstDay}–${lastDay}`,
      amount: revenueForOrders(bucketOrders),
      isCurrent: date >= bucketStart && date < bucketEnd,
    };
  });
}

export function getBestSellingProducts(orders) {
  const byProduct = new Map();
  for (const order of orders) {
    if (order.status === "Cancelled") continue;
    const items = order.items?.length
      ? order.items
      : [{ product: order.product, quantity: order.quantity, unitPrice: order.total }];
    for (const item of items) {
      if (!item.product?._id) continue;
      const id = String(item.product._id);
      const current = byProduct.get(id) || {
        id,
        name: item.product.name,
        units: 0,
        revenue: 0,
      };
      current.units += item.quantity;
      current.revenue += order.items?.length
        ? item.unitPrice * item.quantity
        : order.total;
      byProduct.set(id, current);
    }
  }
  return [...byProduct.values()].sort((first, second) => second.units - first.units);
}

export function getReturningCustomerRate(orders) {
  const customerOrders = new Map();
  for (const order of orders) {
    const customer = order.buyer || order.customer;
    if (order.status === "Cancelled" || !customer?._id) continue;
    const id = String(customer._id);
    customerOrders.set(id, (customerOrders.get(id) || 0) + 1);
  }
  const returningCount = [...customerOrders.values()].filter((count) => count > 1).length;
  const rate = customerOrders.size
    ? Math.round((returningCount / customerOrders.size) * 100)
    : 0;
  return { rate, returningCount, customerCount: customerOrders.size };
}
