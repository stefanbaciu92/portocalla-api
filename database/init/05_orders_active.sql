-- Lets orders be deleted the same way as everything else, by setting is_Active to 0.
-- Unlike the other tables the default is 1, because an order counts as soon as it is placed.
USE `portocalla`;

ALTER TABLE `Orders`
  ADD COLUMN `is_Active` TINYINT(1) NOT NULL DEFAULT 1;
