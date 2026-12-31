import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config(); // Loads variables from .env into process.env

const app = express();
const port = 3000;

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "permatodolist",
  password: process.env.DBPASSWORD, 
  port: 5432,
});
db.connect();


app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let items = [
  { id: 1, title: "Buy milk" },
  { id: 2, title: "Finish homework" },
];

// READ: Sort by newest or oldest created_at (or keep ORDER BY id ASC)
app.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM items ORDER BY created_at DESC");
    res.render("index.ejs", {
      listTitle: "Today",
      listItems: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching items");
  }
});

// CREATE: PostgreSQL automatically populates created_at and updated_at
app.post("/add", async (req, res) => {
  const item = req.body.newItem?.trim();
  if (!item) return res.redirect("/");

  try {
    await db.query("INSERT INTO items (title) VALUES ($1)", [item]);
    res.redirect("/");
  } catch (error) {
    console.error(error);
    res.status(500).send("Error adding item");
  }
});

// UPDATE: Explicitly set updated_at to CURRENT_TIMESTAMP
app.post("/edit", async (req, res) => {
  const item = req.body.updatedItemTitle?.trim();
  const id = req.body.updatedItemId;
  if (!item) return res.redirect("/");

  try {
    await db.query(
      "UPDATE items SET title = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
      [item, id]
    );
    res.redirect("/");
  } catch (error) {
    console.error(error);
    res.status(500).send("Error updating item");
  }
});

app.post("/delete", async(req, res) => {
  const id = req.body.deleteItemId;
  try {
    await db.query("DELETE FROM items WHERE id = $1", [id]);
    res.redirect("/");
  } catch (error) {
    console.log(error);
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
