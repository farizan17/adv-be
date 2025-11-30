CREATE DATABASE IF NOT EXISTS movieapp;
USE movieapp;

CREATE TABLE IF NOT EXISTS genres (
  id_genre INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullname VARCHAR(255) NOT NULL,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  is_verified TINYINT(1) DEFAULT 0,
  verification_token VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS movies (
  id_movie INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  release_date DATE,
  id_genre INT,
  CONSTRAINT fk_genre FOREIGN KEY (id_genre) REFERENCES genres(id_genre) ON DELETE SET NULL
);

INSERT INTO genres (name) VALUES ('Action'), ('Drama'), ('Sci-Fi');

INSERT INTO movies (title, description, release_date, id_genre) VALUES
('Inception', 'Thief who enters dreams to steal secrets.', '2010-07-16', 3),
('Interstellar', 'Explorers travel through a wormhole to save humanity.', '2014-11-07', 3);

ALTER TABLE movies
ADD COLUMN poster VARCHAR(255) NULL AFTER id_genre;
