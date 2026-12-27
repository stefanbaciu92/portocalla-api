-- The two admin accounts added by docker-compose.rebuild.yml.
-- Passwords are bcrypt hashes. Never put a plain password in this file.
USE `portocalla`;

INSERT INTO `Users` (`first_name`, `last_name`, `email`, `password_hash`, `is_Admin`, `is_Active`) VALUES
  ('Stefan', 'Baciu', 'stefanbaciuweb@gmail.com', '$2b$12$vMeGGCDQ7O7nXle2z6q3sO778FUxZG0qRdmR7Cke9LS.KrViNSTIS', 1, 1),
  ('Oana', 'Parache', 'oanaparache@gmail.com', '$2b$12$1IT4xPxuvsiBsciKVa.4TOnBiDEEFbchg1O.G07JrHJBCPGeVll9e', 1, 1);
