-- Adds product prices and user passwords.
USE `portocalla`;

ALTER TABLE `Products`
  ADD COLUMN `price` DECIMAL(10,2) NOT NULL AFTER `name`,
  ADD CONSTRAINT `chk_products_price` CHECK (`price` >= 0);

-- Stores only a hash (such as bcrypt or argon2), never the password itself.
ALTER TABLE `Users`
  ADD COLUMN `password_hash` VARCHAR(255) DEFAULT NULL AFTER `email`;
