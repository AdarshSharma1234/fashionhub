const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const upsertCategory = async (name, slug, department) => {
  await pool.execute(
    `INSERT INTO categories (category_name, category_slug, department, status)
     VALUES (?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE department = VALUES(department), status = 1, category_name = VALUES(category_name)`,
    [name, slug, department]
  );
  const [rows] = await pool.execute('SELECT id FROM categories WHERE category_slug = ?', [slug]);
  return rows[0].id;
};

const upsertBrand = async (name) => {
  const [existing] = await pool.execute('SELECT id FROM brands WHERE brand_name = ?', [name]);
  if (existing.length) return existing[0].id;
  const [result] = await pool.execute('INSERT INTO brands (brand_name, status) VALUES (?, 1)', [name]);
  return result.insertId;
};

async function seed() {
  console.log('Seeding FashionHub database...');

  const adminPassword = await bcrypt.hash('admin123', 12);
  const customerPassword = await bcrypt.hash('customer123', 12);

  await pool.execute(
    `INSERT INTO users (id, first_name, last_name, email, mobile, password, role, status)
     VALUES (1, 'Admin', 'User', 'admin@fashionhub.com', '9876543210', ?, 'admin', 'active')
     ON DUPLICATE KEY UPDATE password = VALUES(password), role = 'admin', status = 'active'`,
    [adminPassword]
  );

  await pool.execute(
    `INSERT INTO users (id, first_name, last_name, email, mobile, password, role, status)
     VALUES (2, 'Priya', 'Sharma', 'customer@fashionhub.com', '9876543211', ?, 'customer', 'active')
     ON DUPLICATE KEY UPDATE password = VALUES(password), status = 'active'`,
    [customerPassword]
  );

  const garmentCats = [
    ['Kurtis', 'kurtis'],
    ['Suits', 'suits'],
    ['Sarees', 'sarees'],
    ['Dresses', 'dresses'],
    ['Tops', 'tops'],
    ['Jeans', 'jeans']
  ];
  const cosmeticCats = [
    ['Lipstick', 'lipstick'],
    ['Kajal', 'kajal'],
    ['Foundation', 'foundation'],
    ['Skincare', 'skincare'],
    ['Face Wash', 'face-wash'],
    ['Serum', 'serum']
  ];

  const catIds = {};
  for (const [name, slug] of garmentCats) catIds[slug] = await upsertCategory(name, slug, 'garment');
  for (const [name, slug] of cosmeticCats) catIds[slug] = await upsertCategory(name, slug, 'cosmetic');

  const brandIds = {};
  for (const brand of ['FabIndia', 'Biba', 'W', 'Lakme', 'Maybelline', 'Minimalist']) {
    brandIds[brand] = await upsertBrand(brand);
  }

  const products = [
    // Demo garments
    [catIds.sarees, brandIds.FabIndia, 'Floral Print Cotton Saree', 'FH-SAR-001', 'Beautiful floral print cotton saree with matching blouse piece.', 'Elegant floral saree', 'garment', 2499, 1999, 50, 1],
    [catIds.kurtis, brandIds.Biba, 'Embroidered Anarkali Kurti', 'FH-KUR-001', 'Stunning embroidered anarkali kurti perfect for festive occasions.', 'Festive anarkali kurti', 'garment', 1899, 1499, 40, 1],
    [catIds.dresses, brandIds.W, 'Maxi Floral Dress', 'FH-DRS-001', 'Flowy maxi dress with delicate floral patterns.', 'Summer maxi dress', 'garment', 1599, null, 35, 1],
    [catIds.tops, brandIds.W, 'Casual Cotton Top', 'FH-TOP-001', 'Comfortable cotton top for everyday wear.', 'Everyday cotton top', 'garment', 799, 599, 60, 0],
    [catIds.jeans, brandIds.Biba, 'High Waist Skinny Jeans', 'FH-JNS-001', 'Stretchable high waist skinny fit jeans.', 'Skinny fit jeans', 'garment', 1299, 999, 45, 0],
    [catIds.suits, brandIds.FabIndia, 'Printed Palazzo Suit', 'FH-SUT-001', 'Comfortable printed kurti with palazzo pants.', 'Kurti palazzo set', 'garment', 1699, 1299, 25, 1],
    [catIds.sarees, brandIds.Biba, 'Silk Banarasi Saree', 'FH-SAR-002', 'Premium Banarasi silk saree with gold zari work.', 'Premium silk saree', 'garment', 5999, 4999, 20, 1],
    // Demo cosmetics
    [catIds.lipstick, brandIds.Lakme, 'Matte Lipstick - Rose Nude', 'FH-LIP-001', 'Long-wear matte lipstick with a rose nude shade.', 'Matte rose nude lipstick', 'cosmetic', 599, 449, 80, 1, JSON.stringify({ shade: 'Rose Nude', finish: 'matte', volume_ml: 4 })],
    [catIds.kajal, brandIds.Maybelline, 'Smudge-Proof Kajal', 'FH-KAJ-001', 'Intense black kajal that lasts up to 12 hours.', '12-hour kajal', 'cosmetic', 249, 199, 100, 1, JSON.stringify({ shade: 'Black', waterproof: true })],
    [catIds.foundation, brandIds.Lakme, 'Ivory Glow Foundation', 'FH-FND-001', 'Lightweight foundation with medium coverage.', 'Ivory glow foundation', 'cosmetic', 899, 749, 40, 0, JSON.stringify({ shade: 'Ivory', skin_type: 'all', spf: 20 })],
    [catIds.skincare, brandIds.Minimalist, 'Vitamin C Moisturizer', 'FH-SKN-001', 'Daily moisturizer with 10% vitamin C.', 'Vitamin C moisturizer', 'cosmetic', 699, null, 55, 1, JSON.stringify({ skin_type: 'dull', volume_ml: 50 })],
    [catIds['face-wash'], brandIds.Minimalist, 'Gentle Salicylic Face Wash', 'FH-FCW-001', 'Face wash with 2% salicylic acid for clear skin.', 'Salicylic face wash', 'cosmetic', 399, 349, 70, 0, JSON.stringify({ skin_type: 'oily', volume_ml: 100 })],
    [catIds.serum, brandIds.Minimalist, 'Niacinamide 10% Serum', 'FH-SER-001', 'Oil-control serum with 10% niacinamide.', 'Niacinamide serum', 'cosmetic', 599, 499, 8, 1, JSON.stringify({ skin_type: 'oily', volume_ml: 30 })]
  ];

  for (const p of products) {
    const [category_id, brand_id, product_name, sku, description, short_description, product_type, price, sale_price, stock, is_featured, attributes] = p;
    await pool.execute(
      `INSERT INTO products (category_id, brand_id, product_name, sku, description, short_description, product_type, price, sale_price, stock, is_featured, attributes, status, low_stock_threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
       ON DUPLICATE KEY UPDATE product_name = VALUES(product_name), price = VALUES(price), sale_price = VALUES(sale_price),
         stock = VALUES(stock), product_type = VALUES(product_type), is_featured = VALUES(is_featured), attributes = VALUES(attributes), status = 'active'`,
      [category_id, brand_id, product_name, sku, description, short_description, product_type, price, sale_price, stock, is_featured, attributes || null, sku === 'FH-SER-001' ? 10 : 5]
    );
  }

  const [allProducts] = await pool.execute('SELECT id, sku, product_type FROM products');
  for (const product of allProducts) {
    if (product.product_type === 'garment') {
      for (const size of ['S', 'M', 'L', 'XL']) {
        await pool.execute(
          `INSERT IGNORE INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)`,
          [product.id, size, 'Blush Pink', 10]
        );
      }
    } else {
      await pool.execute(
        `INSERT IGNORE INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)`,
        [product.id, 'Standard', 'As shown', 20]
      );
    }
  }

  const coupons = [
    ['WELCOME10', 'percentage', 10, 500, 300, '2025-01-01', '2027-12-31'],
    ['FLAT200', 'flat', 200, 1500, 200, '2025-01-01', '2027-12-31'],
    ['FESTIVE25', 'percentage', 25, 2000, 800, '2025-01-01', '2027-12-31']
  ];
  for (const c of coupons) {
    await pool.execute(
      `INSERT INTO coupons (coupon_code, discount_type, discount_value, min_order_amount, max_discount, start_date, end_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE discount_value = VALUES(discount_value), status = 1`,
      c
    );
  }

  await pool.execute('DELETE FROM banners');
  const banners = [
    ['Blush Edit 2026', 'Kurtis, sarees and festive suits up to 40% off', '/products?department=garment', 'home', 1],
    ['Glow Bar', 'Lipstick, kajal, serum and skincare essentials', '/products?department=cosmetic', 'home', 2],
    ['Free Shipping', 'On orders above ₹999 · Code WELCOME10', '/products', 'promotional', 1]
  ];
  for (const b of banners) {
    await pool.execute(
      'INSERT INTO banners (title, subtitle, link_url, banner_type, sort_order, status) VALUES (?, ?, ?, ?, ?, 1)',
      b
    );
  }

  console.log('Seed completed.');
  console.log('Admin:    admin@fashionhub.com / admin123');
  console.log('Customer: customer@fashionhub.com / customer123');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
