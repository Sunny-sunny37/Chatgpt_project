import mysql from'mysql2/promise';
import 'dotenv/config';
const pool = mysql.createPool({
  host: process.env.DB_host || 'localhost',
  user: process.env.DB_user,
  password: process.env.DB_password,
  database: process.env.DB_database,
});
// to checke the varible contain real data
// console.log({
//   host: process.env.DB_host,
//   user: process.env.DB_user,
//   password: process.env.DB_password,
//   database: process.env.DB_database,
// });
export default pool;