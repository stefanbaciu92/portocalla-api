-- Adds the active flag to users, and makes each email usable by one account only.
USE `portocalla`;

ALTER TABLE `Users`
  ADD COLUMN `is_Active` TINYINT(1) NOT NULL DEFAULT 0 AFTER `is_Admin`,
  ADD UNIQUE KEY `uq_users_email` (`email`);
