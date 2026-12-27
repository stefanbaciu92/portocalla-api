-- The whole database structure, with every table in its current form.
-- Runs automatically the first time the MySQL container starts with an empty
-- volume, and on every rebuild. It never changes a database that already exists.
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `portocalla`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `portocalla`;

-- password_hash holds only a bcrypt hash, never the password itself.
CREATE TABLE `Users` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `first_name`    VARCHAR(20)  DEFAULT NULL,
  `last_name`     VARCHAR(20)  DEFAULT NULL,
  `email`         VARCHAR(255) DEFAULT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `phone_number`  VARCHAR(20)  DEFAULT NULL,
  `address`       VARCHAR(500) DEFAULT NULL,
  `is_Admin`      TINYINT(1)   NOT NULL DEFAULT 0,
  `is_Active`     TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB;

-- Each name is allowed once, whether the category is active or not. The collation
-- ignores case and accents, so "Fructe" and "fructe" are the same name.
CREATE TABLE `Categories` (
  `id`        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`      VARCHAR(255) NOT NULL,
  `is_Active` TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_name` (`name`)
) ENGINE=InnoDB;

-- quantity: how many pieces are in stock.
-- order_number: position in the full product list.
-- order_number_by_category: position inside the product's category.
-- The API sets both positions: new products go last, and admins change the order by dragging.
CREATE TABLE `Products` (
  `id`                       INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `name`                     VARCHAR(255)  NOT NULL,
  `description`              TEXT          DEFAULT NULL,
  `price`                    DECIMAL(10,2) NOT NULL,
  `quantity`                 INT UNSIGNED  NOT NULL DEFAULT 0,
  `category_id`              INT UNSIGNED  NOT NULL,
  `order_number`             INT UNSIGNED  NOT NULL,
  `order_number_by_category` INT UNSIGNED  NOT NULL,
  `is_Active`                TINYINT(1)    NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_products_category` (`category_id`),
  CONSTRAINT `chk_products_price` CHECK (`price` >= 0),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`)
    REFERENCES `Categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- `blob` is a reserved word in MySQL, so it always needs backticks in queries.
-- MEDIUMBLOB holds up to 16 MB per image.
CREATE TABLE `Images` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id`   INT UNSIGNED NOT NULL,
  `blob`         MEDIUMBLOB   NOT NULL,
  `order_number` INT UNSIGNED DEFAULT NULL,
  `is_Active`    TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_images_product` (`product_id`),
  CONSTRAINT `fk_images_product` FOREIGN KEY (`product_id`)
    REFERENCES `Products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- user_id is optional, so guests can order without an account.
-- is_Active defaults to 1 here, because an order counts as soon as it is placed.
CREATE TABLE `Orders` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED DEFAULT NULL,
  `first_name` VARCHAR(20)  DEFAULT NULL,
  `last_name`  VARCHAR(20)  DEFAULT NULL,
  `address`    VARCHAR(500) DEFAULT NULL,
  `awb`        VARCHAR(50)  DEFAULT NULL,
  `status`     VARCHAR(50)  DEFAULT NULL,
  `courier`    VARCHAR(100) DEFAULT NULL,
  `is_Active`  TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_orders_user` (`user_id`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`)
    REFERENCES `Users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- One row per product in an order.
CREATE TABLE `Order_Items` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id`   INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `quantity`   INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_order_items_order_product` (`order_id`, `product_id`),
  KEY `idx_order_items_product` (`product_id`),
  CONSTRAINT `chk_order_items_quantity` CHECK (`quantity` > 0),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`)
    REFERENCES `Orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`)
    REFERENCES `Products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
