import mysql from "mysql2/promise";
import "dotenv/config";

const pool = mysql.createPool({
  host: process.env.DB_host,
  port: Number(process.env.DB_port || 4000),
  user: process.env.DB_user,
  password: process.env.DB_password,
  database: process.env.DB_name,

  ssl: {
    minVersion: "TLSv1.2",
  },

  waitForConnections: true,
  connectionLimit: 10,
});

export default pool;
