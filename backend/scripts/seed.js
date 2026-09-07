const bcrypt = require('bcryptjs');
const pool = require('../config/db');

async function seed() {
  console.log('Seeding FashionHub database...');

  const adminPassword = await bcrypt.hash('admin123', 12);
  const customerPassword = await bcrypt.hash('customer123', 12);

  await pool.execute(
    `INSERT IGNORE INTO users (id, first_name, last_name, email, mobile, password, role, status)
     VALUES (1, 'Admin', 'User', 'admin@fashionhub.com', '9876543210', ?, 'admin', 'active')`,
    [adminPassword]
  );

  await pool.execute(
    `INSERT IGNORE INTO users (id, first_name, last_name, email, mobile, password, role, status)
     VALUES (2, 'Priya', 'Sharma', 'customer@fashionhub.com', '9876543211', ?, 'customer', 'active')`,
    [customerPassword]
  );

  const categories = [
    ['Sarees', 'sarees'],
    ['Kurtis', 'kurtis'],
    ['Dresses', 'dresses'],
    ['Tops', 'tops'],
    ['Jeans', 'jeans'],
    ['Western Wear', 'western-wear'],
    ['Suits', 'suits']
  ];

  for (const [name, slug] of categories) {
    await pool.execute(
      'INSERT IGNORE INTO categories (category_name, category_slug, status) VALUES (?, ?, 1)',
      [name, slug]
    );
  }

  const brands = ['FabIndia', 'Biba', 'W', 'Global Desi', 'Aurelia', 'Libas'];
  for (const brand of brands) {
    await pool.execute('INSERT IGNORE INTO brands (brand_name, status) VALUES (?, 1)', [brand]);
  }

  const products = [
    [1, 1, 'Floral Print Cotton Saree', 'FH-SAR-001', 'Beautiful floral print cotton saree with matching blouse piece.', 'Elegant floral saree', 2499, 1999, 50],
    [2, 2, 'Embroidered Anarkali Kurti', 'FH-KUR-001', 'Stunning embroidered anarkali kurti perfect for festive occasions.', 'Festive anarkali kurti', 1899, 1499, 40],
    [3, 3, 'Maxi Floral Dress', 'FH-DRS-001', 'Flowy maxi dress with delicate floral patterns.', 'Summer maxi dress', 1599, null, 35],
    [4, 4, 'Casual Cotton Top', 'FH-TOP-001', 'Comfortable cotton top for everyday wear.', 'Everyday cotton top', 799, 599, 60],
    [5, 5, 'High Waist Skinny Jeans', 'FH-JNS-001', 'Stretchable high waist skinny fit jeans.', 'Skinny fit jeans', 1299, 999, 45],
    [6, 6, 'Off-Shoulder Western Top', 'FH-WST-001', 'Trendy off-shoulder top for party wear.', 'Party wear top', 999, 799, 30],
    [1, 3, 'Silk Banarasi Saree', 'FH-SAR-002', 'Premium Banarasi silk saree with gold zari work.', 'Premium silk saree', 5999, 4999, 20],
    [2, 4, 'Printed Palazzo Set', 'FH-KUR-002', 'Comfortable printed kurti with palazzo pants.', 'Kurti palazzo set', 1699, 1299, 25]
  ];

  for (const p of products) {
    await pool.execute(
      `INSERT IGNORE INTO products (category_id, brand_id, product_name, sku, description, short_description, price, sale_price, stock, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      p
    );
  }

  for (let i = 1; i <= 8; i++) {
    const sizes = ['S', 'M', 'L', 'XL'];
    const colors = ['Red', 'Blue', 'Green', 'Black', 'Pink'];
    for (const size of sizes) {
      await pool.execute(
        'INSERT IGNORE INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)',
        [i, size, colors[i % colors.length], Math.floor(Math.random() * 20) + 5]
      );
    }
  }

  const coupons = [
    ['WELCOME10', 'percentage', 10, 500, '2025-01-01', '2026-12-31'],
    ['FLAT200', 'flat', 200, 1500, '2025-01-01', '2026-12-31'],
    ['FESTIVE25', 'percentage', 25, 2000, '2025-01-01', '2026-12-31']
  ];

  for (const c of coupons) {
    await pool.execute(
      'INSERT IGNORE INTO coupons (coupon_code, discount_type, discount_value, min_order_amount, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, 1)',
      c
    );
  }

  const banners = [
    ['Summer Collection 2026', 'Up to 50% off on Kurtis & Dresses', 'home', 1],
    ['New Arrivals', 'Discover the latest in ethnic wear', 'home', 2],
    ['Festive Sale', 'Special discounts on Sarees', 'promotional', 1]
  ];

  for (const b of banners) {
    await pool.execute(
      'INSERT IGNORE INTO banners (title, subtitle, banner_type, sort_order, status) VALUES (?, ?, ?, ?, 1)',
      b
    );
  }

  console.log('Seed completed!');
  console.log('Admin login: admin@fashionhub.com / admin123');
  console.log('Customer login: customer@fashionhub.com / customer123');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
