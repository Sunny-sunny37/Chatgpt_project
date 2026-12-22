import pool from "../../../../DB/db.config.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ensureUsersTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

const validateUserInput = ({ firstName, lastName, email }) => {
  const cleanFirstName = typeof firstName === "string" ? firstName.trim() : "";
  const cleanLastName = typeof lastName === "string" ? lastName.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!cleanFirstName || !cleanLastName || !cleanEmail) {
    const error = new Error("First name, last name, and email are required.");
    error.status = 400;
    throw error;
  }

  if (!EMAIL_REGEX.test(cleanEmail)) {
    const error = new Error("Please enter a valid email address.");
    error.status = 400;
    throw error;
  }

  return { cleanFirstName, cleanLastName, cleanEmail };
};

export const registerUserService = async ({ firstName, lastName, email }) => {
  const { cleanFirstName, cleanLastName, cleanEmail } = validateUserInput({
    firstName,
    lastName,
    email,
  });

  const [existingRows] = await pool.execute(
    `SELECT id FROM users WHERE email = ? LIMIT 1`,
    [cleanEmail],
  );

  if (existingRows.length > 0) {
    const error = new Error(
      "An account with this email is already registered. Please sign in instead.",
    );
    error.status = 409;
    throw error;
  }

  const [insertResult] = await pool.execute(
    `INSERT INTO users (first_name, last_name, email) VALUES (?, ?, ?)`,
    [cleanFirstName, cleanLastName, cleanEmail],
  );

  const [createdRows] = await pool.execute(
    `SELECT id, first_name, last_name, email, created_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [insertResult.insertId],
  );

  return createdRows[0];
};

export const signInUserService = async ({ firstName, lastName, email }) => {
  const { cleanFirstName, cleanLastName, cleanEmail } = validateUserInput({
    firstName,
    lastName,
    email,
  });

  const [existingRows] = await pool.execute(
    `SELECT id, first_name, last_name, email, created_at
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [cleanEmail],
  );

  if (existingRows.length === 0) {
    const error = new Error(
      "No registered member found with this email. Please register first.",
    );
    error.status = 404;
    throw error;
  }

  const existingUser = existingRows[0];
  if (
    existingUser.first_name.toLowerCase() !== cleanFirstName.toLowerCase() ||
    existingUser.last_name.toLowerCase() !== cleanLastName.toLowerCase()
  ) {
    const error = new Error(
      "First name or last name does not match the registered email.",
    );
    error.status = 401;
    throw error;
  }

  return existingUser;
};

export const getRegisteredMembersService = async () => {
  const [rows] = await pool.execute(
    `SELECT id, first_name, last_name, created_at
     FROM users
     ORDER BY created_at DESC`,
  );
  return rows;
};
