-- Optional SQL seed. Prefer: cd backend && npm run migrate && npm run seed
-- Demo accounts (passwords are bcrypt hashes for admin123 / customer123):
-- Admin:    admin@fashionhub.com / admin123
-- Customer: customer@fashionhub.com / customer123
-- Garment SKUs: FH-SAR-001, FH-KUR-001, FH-DRS-001, FH-TOP-001, FH-JNS-001, FH-SUT-001, FH-SAR-002
-- Cosmetic SKUs: FH-LIP-001, FH-KAJ-001, FH-FND-001, FH-SKN-001, FH-FCW-001, FH-SER-001 (low stock)

USE fashionhub;
SELECT 'Run backend/scripts/seed.js after schema + migrate so passwords are hashed correctly.' AS notice;
