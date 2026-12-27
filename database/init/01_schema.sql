-- Runs automatically the first time the MySQL container starts with an empty volume.
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `portocalla`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `portocalla`;

CREATE TABLE `Users` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `first_name`   VARCHAR(20)  DEFAULT NULL,
  `last_name`    VARCHAR(20)  DEFAULT NULL,
  `email`        VARCHAR(255) DEFAULT NULL,
  `phone_number` VARCHAR(20)  DEFAULT NULL,
  `is_Admin`     TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

CREATE TABLE `Categories` (
  `id`        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`      VARCHAR(255) NOT NULL,
  `is_Active` TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

-- order_number: position in the full product list.
-- order_number_by_category: position inside the product's category.
CREATE TABLE `Products` (
  `id`                       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`                     VARCHAR(255) NOT NULL,
  `category_id`              INT UNSIGNED NOT NULL,
  `order_number`             INT UNSIGNED DEFAULT NULL,
  `order_number_by_category` INT UNSIGNED DEFAULT NULL,
  `is_Active`                TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_products_category` (`category_id`),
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

CREATE TABLE `Orders` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(20)  DEFAULT NULL,
  `last_name`  VARCHAR(20)  DEFAULT NULL,
  `address`    VARCHAR(500) DEFAULT NULL,
  `awb`        VARCHAR(50)  DEFAULT NULL,
  `status`     VARCHAR(50)  DEFAULT NULL,
  `courier`    VARCHAR(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;
