import pool from "../database.js";

export async function getList(req, res) {
  try {
    const { genre, sortBy, search } = req.query;

    let sql = `
      SELECT m.id_movie, m.title, m.description,
             DATE_FORMAT(m.release_date, '%Y-%m-%d') AS release_date,
             m.id_genre, g.name AS genre_name
      FROM movies m
      LEFT JOIN genres g ON m.id_genre = g.id_genre
    `;

    const params = [];
    const conditions = [];

    if (genre) {
      if (/^\d+$/.test(genre)) {
        conditions.push("m.id_genre = ?");
        params.push(genre);
      } else {
        conditions.push("g.name = ?");
        params.push(genre);
      }
    }

    if (search) {
      conditions.push("m.title LIKE ?");
      params.push(`%${search}%`);
    }

    if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");

    if (sortBy === "title") sql += " ORDER BY m.title ASC";
    else if (sortBy === "release_date") sql += " ORDER BY m.release_date DESC";
    else sql += " ORDER BY m.id_movie DESC";

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("GET /movies ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getById(req, res) {
  try {
    const id = Number(req.params.id);

    const [rows] = await pool.query(
      `SELECT m.id_movie, m.title, m.description,
              DATE_FORMAT(m.release_date, '%Y-%m-%d') AS release_date,
              m.id_genre, g.name AS genre_name
       FROM movies m
       LEFT JOIN genres g ON m.id_genre = g.id_genre
       WHERE m.id_movie = ?`,
      [id]
    );

    if (!rows.length)
      return res.status(404).json({ message: "Movie not found" });

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
}

export async function createMovie(req, res) {
  try {
    const { title, description, release_date, id_genre } = req.body;

    const [result] = await pool.query(
      `INSERT INTO movies (title, description, release_date, id_genre)
       VALUES (?, ?, ?, ?)`,
      [title, description, release_date, id_genre]
    );

    const [rows] = await pool.query("SELECT * FROM movies WHERE id_movie = ?", [
      result.insertId,
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
}

export async function updateMovie(req, res) {
  try {
    const id = Number(req.params.id);

    const allowed = ["title", "description", "release_date", "id_genre"];
    const keys = Object.keys(req.body).filter((k) => allowed.includes(k));

    if (!keys.length)
      return res.status(400).json({ message: "No valid fields" });

    const setClause = keys.map((k) => `${k} = ?`).join(", ");
    const values = keys.map((k) => req.body[k]);
    values.push(id);

    await pool.query(
      `UPDATE movies SET ${setClause} WHERE id_movie = ?`,
      values
    );

    const [rows] = await pool.query("SELECT * FROM movies WHERE id_movie = ?", [
      id,
    ]);

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
}

export async function deleteMovie(req, res) {
  try {
    const id = Number(req.params.id);

    const [result] = await pool.query("DELETE FROM movies WHERE id_movie = ?", [
      id,
    ]);

    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Movie not found" });

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
}
