const config = require('../config/config');

const unitPrice = (item) => {
  const sale = item.sale_price != null ? Number(item.sale_price) : null;
  const price = Number(item.price);
  if (sale != null && sale > 0 && sale < price) return sale;
  return price;
};

const applyCoupon = (subtotal, coupon) => {
  if (!coupon) return 0;
  let discount = coupon.discount_type === 'percentage'
    ? subtotal * (Number(coupon.discount_value) / 100)
    : Number(coupon.discount_value);
  if (coupon.max_discount != null) {
    discount = Math.min(discount, Number(coupon.max_discount));
  }
  return Math.min(discount, subtotal);
};

const shippingCost = (subtotal) => (
  subtotal >= config.shipping.freeAbove ? 0 : config.shipping.defaultCost
);

const summarizeCart = (items, coupon) => {
  const lines = items.map((item) => {
    const price = unitPrice(item);
    const quantity = Number(item.quantity);
    return {
      ...item,
      unit_price: price,
      line_total: Number((price * quantity).toFixed(2))
    };
  });
  const subtotal = Number(lines.reduce((sum, line) => sum + line.line_total, 0).toFixed(2));
  const discount = Number(applyCoupon(subtotal, coupon).toFixed(2));
  const shipping = shippingCost(subtotal - discount > 0 ? subtotal : 0);
  const total = Number((subtotal - discount + shipping).toFixed(2));
  return {
    items: lines,
    subtotal,
    discount,
    shipping,
    total,
    itemCount: lines.reduce((sum, line) => sum + Number(line.quantity), 0)
  };
};

const rupeesToPaise = (amount) => Math.round(Number(amount) * 100);

module.exports = {
  unitPrice,
  applyCoupon,
  shippingCost,
  summarizeCart,
  rupeesToPaise
};
