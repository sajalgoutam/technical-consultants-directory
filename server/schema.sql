CREATE DATABASE IF NOT EXISTS consultants_db;
USE consultants_db;

CREATE TABLE IF NOT EXISTS consultants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  photo LONGTEXT,
  title VARCHAR(150) NOT NULL,
  skills JSON NOT NULL,
  experience VARCHAR(50) NOT NULL,
  location VARCHAR(120) NOT NULL,
  hourly_rate DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  plan VARCHAR(50) NOT NULL DEFAULT 'Standard',
  rating DECIMAL(2, 1) NOT NULL DEFAULT 0.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO consultants (name, photo, title, skills, experience, location, hourly_rate, plan, rating)
VALUES
  ('Rahul Sharma', '/consultants/Rahul.jpg', 'Java Spring Boot Developer', JSON_ARRAY('Java', 'Spring Boot', 'MySQL'), '3 Years', 'Nagpur, India', 35.00, 'Verified', 4.8),
  ('Priya Patel', '/consultants/priya.jpg', 'Python Django Developer', JSON_ARRAY('Python', 'Django', 'REST API'), '4 Years', 'Pune, India', 45.00, 'Premium', 4.9),
  ('Amit Verma', '/consultants/amit.jpg', 'React Frontend Developer', JSON_ARRAY('React', 'JavaScript', 'CSS'), '2 Years', 'Mumbai, India', 25.00, 'Standard', 4.5),
  ('Neha Singh', '/consultants/neha.jpg', 'Cloud Solutions Architect', JSON_ARRAY('AWS', 'Cloud', 'DevOps'), '6 Years', 'Bangalore, India', 75.00, 'Exclusive Partner', 5.0),
  ('Karan Mehta', '/consultants/karan.jpg', 'Java Backend Developer', JSON_ARRAY('Java', 'Spring Boot', 'Hibernate'), '2 Years', 'Nagpur, India', 30.00, 'Verified', 4.6),
  ('Anjali Deshmukh', '/consultants/anjali.jpg', 'Python Developer', JSON_ARRAY('Python', 'Django', 'Flask'), '3 Years', 'Pune, India', 40.00, 'Premium', 4.7),
  ('Rohit Gupta', '/consultants/rohit.jpg', 'Frontend Developer', JSON_ARRAY('React', 'JavaScript', 'HTML'), '1 Year', 'Mumbai, India', 25.00, 'Standard', 4.3),
  ('Sneha Rao', '/consultants/sneha.jpg', 'Cloud Engineer', JSON_ARRAY('AWS', 'Azure', 'DevOps'), '5 Years', 'Bangalore, India', 70.00, 'Exclusive Partner', 4.9);

CREATE TABLE IF NOT EXISTS clients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  mobile VARCHAR(20) NOT NULL,
  plan VARCHAR(50) NOT NULL DEFAULT 'Client Free',
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consultant_inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultant_id INT NOT NULL,
  sender_name VARCHAR(120) NOT NULL,
  sender_email VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inquiry_consultant
    FOREIGN KEY (consultant_id) REFERENCES consultants(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS membership_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(30) NOT NULL,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL,
  price_label VARCHAR(80) NOT NULL DEFAULT 'Custom Pricing',
  sort_order INT NOT NULL DEFAULT 1
);

INSERT INTO membership_plans (category, name, description, price_label, sort_order)
VALUES
  ('consultant', 'Basic', 'For new consultants', 'Custom Pricing', 1),
  ('consultant', 'Standard', 'For growing professionals', 'Custom Pricing', 2),
  ('consultant', 'Premium', 'For experienced consultants', 'Custom Pricing', 3),
  ('consultant', 'Exclusive', 'For top-level consultants', 'Custom Pricing', 4),
  ('client', 'Basic', 'For individuals and startups', 'Custom Pricing', 1),
  ('client', 'Standard', 'For growing businesses', 'Custom Pricing', 2),
  ('client', 'Premium', 'For active project owners', 'Custom Pricing', 3),
  ('client', 'Enterprise', 'For larger organizations', 'Custom Pricing', 4);
