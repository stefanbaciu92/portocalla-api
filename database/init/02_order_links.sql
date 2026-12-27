-- Connects Orders to Users and Products.
USE `portocalla`;

-- user_id is optional, so guests can order without an account.
ALTER TABLE `Orders`
  ADD COLUMN `user_id` INT UNSIGNED DEFAULT NULL AFTER `id`,
  ADD KEY `idx_orders_user` (`user_id`),
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`)
    REFERENCES `Users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- One row per product in an order. A product that has been ordered can't be
-- deleted; set its is_Active to 0 instead.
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
