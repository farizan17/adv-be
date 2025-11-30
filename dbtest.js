import pool from "./database.js";

(async () => {
  try {
    const [rows] = await pool.query("SELECT DATABASE() AS db, 1+1 AS test");
    console.log("DB test OK:", rows);
  } catch (err) {
    console.error("DB test failed:", err);
  } finally {
    process.exit();
  }
})();
