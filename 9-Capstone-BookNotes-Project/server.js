import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import axios from "axios";
import dotenv from "dotenv";
import { dirname } from "path";
import { fileURLToPath } from "url";

// Load environment variables from .env file
dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const port = 3000;

// Initialize PostgreSQL client using environment variables
const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "booknotes",
  password: process.env.DBPASSWORD,
  port: 5432,
});

db.connect();

// Configure EJS templating engine and middleware
app.set("view engine", "ejs");
app.set("views", "views");
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

/////////////////////////////////////////////////////////////////////////
// HELPER FUNCTIONS
/////////////////////////////////////////////////////////////////////////

/**
 * Fetches a book cover URL from the Open Library API using Axios.
 * Searches by ISBN first if provided; otherwise searches by book title.
 * Falls back to a local placeholder image if no cover is found or if the API fails.
 */
async function fetchBookCover(title, isbn) {
  const fallbackCover = "/images/default-cover.png";

  try {
    const cleanIsbn = isbn?.trim();
    const cleanTitle = title?.trim();

    if (!cleanIsbn && !cleanTitle) {
      return fallbackCover;
    }

    const queryParam = cleanIsbn
      ? `isbn=${encodeURIComponent(cleanIsbn)}`
      : `title=${encodeURIComponent(cleanTitle)}`;

    // Include /search.json? before ${queryParam}
    const response = await axios.get(
      `https://openlibrary.org/search.json?${queryParam}&limit=1`
    );

    const bookDoc = response.data.docs?.[0];

    if (bookDoc && bookDoc.cover_i) {
      return `https://covers.openlibrary.org/b/id/${bookDoc.cover_i}-L.jpg`;
    }

    if (cleanIsbn) {
      return `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(cleanIsbn)}-L.jpg`;
    }

    return fallbackCover;
  } catch (error) {
    console.error("Open Library API error:", error.message);
    return fallbackCover;
  }
}


// Helper functions to populate dropdown menus in new.ejs and edit.ejs
async function getAuthors() {
  const result = await db.query("SELECT * FROM authors ORDER BY author_name ASC");
  return result.rows;
}

async function getPublishers() {
  const result = await db.query("SELECT * FROM publishers ORDER BY publisher_name ASC");
  return result.rows;
}

async function getCategories() {
  const result = await db.query("SELECT * FROM categories ORDER BY category_name ASC");
  return result.rows;
}

/////////////////////////////////////////////////////////////////////////
// PUBLIC FRONTEND ROUTES (READ & SORT)
/////////////////////////////////////////////////////////////////////////

// Home page: Display all books sorted alphabetically by title by default
app.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM books ORDER BY book_title ASC");
    res.render("index.ejs", {
      listTitle: "Welcome to BookNotes",
      frontPageText:
        "This is my interpretation of Capstone Project 5 from Udemy Instructor Dr. Angela Yu's Web Developer Bootcamp. It is inspired by Derek Sivers's website devoted to documenting the non-fiction books he has read.",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error loading home page:", error);
    res.status(500).send("Unable to load books from the database.");
  }
});

// Sort books by highest rating first (NULL ratings placed last)
app.post("/rating", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM books ORDER BY rating DESC NULLS LAST, book_title ASC"
    );
    res.render("index.ejs", {
      listTitle: "Top Rated Books",
      frontPageText: "Books sorted from highest to lowest rating.",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error sorting by rating:", error);
    res.status(500).send("Unable to sort books by rating.");
  }
});

// Sort books by most recently read date
app.post("/most-recent", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM books ORDER BY date_read DESC NULLS LAST"
    );
    res.render("index.ejs", {
      listTitle: "Most Recently Read Books",
      frontPageText: "Books sorted by the date they were read, newest first.",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error sorting by recency:", error);
    res.status(500).send("Unable to sort books by date read.");
  }
});

// Sort books alphabetically by title
app.post("/title", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM books ORDER BY book_title ASC");
    res.render("index.ejs", {
      listTitle: "Books Sorted by Title",
      frontPageText: "Books sorted alphabetically by title.",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error sorting by title:", error);
    res.status(500).send("Unable to sort books by title.");
  }
});

// View full notes and metadata for a single book
app.get("/book/notes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    // Use LEFT JOIN so a book still displays even if an author, publisher, or category was deleted
    const result = await db.query(
      `SELECT books.*, authors.author_name, publishers.publisher_name, categories.category_name
       FROM books
       LEFT JOIN authors ON books.author_id = authors.author_id
       LEFT JOIN publishers ON books.publisher_id = publishers.publisher_id
       LEFT JOIN categories ON books.category_id = categories.category_id
       WHERE books.book_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).render(__dirname + "/views/404.ejs", {
        pageTitle: "Book not found...",
      });
    }

    res.render(__dirname + "/views/book-details.ejs", {
      listTitle: "View Book",
      welcomeMessage: "Additional information about this book...",
      items: result.rows,
    });
  } catch (error) {
    console.error("Error loading book details:", error);
    res.status(500).send("Unable to load book details.");
  }
});

/////////////////////////////////////////////////////////////////////////
// ADMIN DASHBOARD & BOOKS CRUD
/////////////////////////////////////////////////////////////////////////

// Display main admin book management table
app.get("/admin", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT books.*, authors.author_name, publishers.publisher_name, categories.category_name
       FROM books
       LEFT JOIN authors ON books.author_id = authors.author_id
       LEFT JOIN publishers ON books.publisher_id = publishers.publisher_id
       LEFT JOIN categories ON books.category_id = categories.category_id
       ORDER BY books.book_id ASC`
    );
    res.render(__dirname + "/views/admin.ejs", {
      listTitle: "Welcome to the BookNotes Admin Area",
      welcomeMessage: "Manage your items here",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error loading admin dashboard:", error);
    res.status(500).send("Unable to load admin dashboard.");
  }
});

// Render form to add a new book with populated dropdowns
app.get("/admin/books/add", async (req, res) => {
  try {
    const [authors, publishers, categories] = await Promise.all([
      getAuthors(),
      getPublishers(),
      getCategories(),
    ]);

    res.render(__dirname + "/views/new.ejs", {
      listTitle: "Add New Book",
      welcomeMessage: "New book form",
      listAuthors: authors,
      listPublishers: publishers,
      listCategories: categories,
    });
  } catch (error) {
    console.error("Error loading add book form:", error);
    res.status(500).send("Unable to load the Add Book form.");
  }
});

// Insert a new book into PostgreSQL (auto-fetching cover from Open Library via Axios if left blank)
app.post("/admin/books/add-book", async (req, res) => {
  const {
    book_title,
    book_subtitle,
    book_edition,
    author_id,
    publisher_id,
    category_id,
    publication_year,
    book_isbn,
    book_cover_image,
    rating,
    date_read,
    book_notes,
  } = req.body;

  try {
    // Use manual cover URL if provided; otherwise query Open Library via Axios
    const coverImageUrl = book_cover_image?.trim()
      ? book_cover_image.trim()
      : await fetchBookCover(book_title, book_isbn);

    await db.query(
      `INSERT INTO books (
        book_title, book_subtitle, book_edition, author_id, publisher_id,
        category_id, publication_year, book_isbn, book_cover_image, rating, date_read, book_notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING book_id`,
      [
        book_title,
        book_subtitle,
        book_edition,
        author_id || null,
        publisher_id || null,
        category_id || null,
        publication_year,
        book_isbn?.trim() || null,
        coverImageUrl,
        rating ? parseInt(rating) : null,
        date_read || null,
        book_notes,
      ]
    );
    res.redirect("/admin");
  } catch (err) {
    console.error("Error adding book:", err);
    res.status(500).send("Error saving new book to the database.");
  }
});

// Render edit form for a specific book with full dropdown lists
app.get("/admin/books/edit/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [bookResult, authors, publishers, categories] = await Promise.all([
      db.query("SELECT * FROM books WHERE book_id = $1", [id]),
      getAuthors(),
      getPublishers(),
      getCategories(),
    ]);

    res.render(__dirname + "/views/edit.ejs", {
      listTitle: "Edit Book",
      welcomeMessage: "Edit book form",
      items: bookResult.rows,
      listAuthors: authors,
      listPublishers: publishers,
      listCategories: categories,
    });
  } catch (error) {
    console.error("Error loading edit book form:", error);
    res.status(500).send("Unable to load the Edit Book form.");
  }
});

// Update an existing book in PostgreSQL
app.post("/admin/books/edit-book/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const {
    book_title,
    book_subtitle,
    book_edition,
    author_id,
    publisher_id,
    category_id,
    publication_year,
    book_isbn,
    book_cover_image,
    rating,
    date_read,
    book_notes,
  } = req.body;

  try {
    // Re-fetch cover from Open Library via Axios if the user cleared the cover URL field
    const coverImageUrl = book_cover_image?.trim()
      ? book_cover_image.trim()
      : await fetchBookCover(book_title, book_isbn);

    await db.query(
      `UPDATE books SET
        book_title = $1, book_subtitle = $2, book_edition = $3, author_id = $4,
        publisher_id = $5, category_id = $6, publication_year = $7, book_isbn = $8,
        book_cover_image = $9, rating = $10, date_read = $11, book_notes = $12
       WHERE book_id = $13`,
      [
        book_title,
        book_subtitle,
        book_edition,
        author_id || null,
        publisher_id || null,
        category_id || null,
        publication_year,
        book_isbn?.trim() || null,
        coverImageUrl,
        rating ? parseInt(rating) : null,
        date_read || null,
        book_notes,
        id,
      ]
    );
    res.redirect("/admin");
  } catch (err) {
    console.error("Error updating book:", err);
    res.status(500).send("Error updating book in the database.");
  }
});

// Delete a book from PostgreSQL
app.post("/admin/books/delete-book", async (req, res) => {
  const id = req.body.delete_book_id;
  try {
    await db.query("DELETE FROM books WHERE book_id = $1", [id]);
    res.redirect("/admin");
  } catch (err) {
    console.error("Error deleting book:", err);
    res.status(500).send("Error deleting book.");
  }
});

/////////////////////////////////////////////////////////////////////////
// PUBLISHERS CRUD
/////////////////////////////////////////////////////////////////////////

app.get("/admin/publishers", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM publishers ORDER BY publisher_id ASC");
    res.render(__dirname + "/views/publishers.ejs", {
      listTitle: "Publishers List",
      welcomeMessage: "Manage your publishers here",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error fetching publishers:", error);
    res.status(500).send("Unable to load publishers.");
  }
});

app.get("/admin/publishers/add", (req, res) => {
  res.render(__dirname + "/views/publisher-new.ejs", {
    listTitle: "Add New Publisher",
    welcomeMessage: "New publisher form",
  });
});

app.post("/admin/publishers/add-publisher", async (req, res) => {
  const { publisher_name } = req.body;
  try {
    await db.query("INSERT INTO publishers (publisher_name) VALUES ($1)", [
      publisher_name?.trim(),
    ]);
    res.redirect("/admin/publishers");
  } catch (err) {
    console.error("Error adding publisher:", err);
    res.status(500).send("Error adding publisher.");
  }
});

app.get("/admin/publishers/edit/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await db.query("SELECT * FROM publishers WHERE publisher_id = $1", [id]);
    res.render(__dirname + "/views/publisher-edit.ejs", {
      listTitle: "Edit Publisher",
      welcomeMessage: "Edit publisher form",
      items: result.rows,
    });
  } catch (error) {
    console.error("Error loading publisher:", error);
    res.status(500).send("Unable to load publisher.");
  }
});

app.post("/admin/publishers/edit-publisher/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { publisher_name } = req.body;
  try {
    await db.query("UPDATE publishers SET publisher_name = $1 WHERE publisher_id = $2", [
      publisher_name?.trim(),
      id,
    ]);
    res.redirect("/admin/publishers");
  } catch (err) {
    console.error("Error updating publisher:", err);
    res.status(500).send("Error updating publisher.");
  }
});

app.post("/admin/publishers/delete-publisher", async (req, res) => {
  const id = req.body.delete_publisher_id;
  try {
    await db.query("DELETE FROM publishers WHERE publisher_id = $1", [id]);
    res.redirect("/admin/publishers");
  } catch (err) {
    console.error("Error deleting publisher:", err);
    res.status(500).send("Error deleting publisher.");
  }
});

/////////////////////////////////////////////////////////////////////////
// CATEGORIES CRUD
/////////////////////////////////////////////////////////////////////////

app.get("/admin/categories", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM categories ORDER BY category_id ASC");
    res.render(__dirname + "/views/categories.ejs", {
      listTitle: "Categories List",
      welcomeMessage: "Manage your categories here",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).send("Unable to load categories.");
  }
});

app.get("/admin/categories/add", (req, res) => {
  res.render(__dirname + "/views/category-new.ejs", {
    listTitle: "Add New Category",
    welcomeMessage: "New category form",
  });
});

app.post("/admin/categories/add-category", async (req, res) => {
  const { category_name } = req.body;
  try {
    await db.query("INSERT INTO categories (category_name) VALUES ($1)", [
      category_name?.trim(),
    ]);
    res.redirect("/admin/categories");
  } catch (err) {
    console.error("Error adding category:", err);
    res.status(500).send("Error adding category.");
  }
});

app.get("/admin/categories/edit/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await db.query("SELECT * FROM categories WHERE category_id = $1", [id]);
    res.render(__dirname + "/views/category-edit.ejs", {
      listTitle: "Edit Category",
      welcomeMessage: "Edit category form",
      items: result.rows,
    });
  } catch (error) {
    console.error("Error loading category:", error);
    res.status(500).send("Unable to load category.");
  }
});

app.post("/admin/categories/edit-category/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { category_name } = req.body;
  try {
    await db.query("UPDATE categories SET category_name = $1 WHERE category_id = $2", [
      category_name?.trim(),
      id,
    ]);
    res.redirect("/admin/categories");
  } catch (err) {
    console.error("Error updating category:", err);
    res.status(500).send("Error updating category.");
  }
});

app.post("/admin/categories/delete-category", async (req, res) => {
  const id = req.body.delete_category_id;
  try {
    await db.query("DELETE FROM categories WHERE category_id = $1", [id]);
    res.redirect("/admin/categories");
  } catch (err) {
    console.error("Error deleting category:", err);
    res.status(500).send("Error deleting category.");
  }
});

/////////////////////////////////////////////////////////////////////////
// AUTHORS CRUD
/////////////////////////////////////////////////////////////////////////

app.get("/admin/authors", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM authors ORDER BY author_id ASC");
    res.render(__dirname + "/views/authors.ejs", {
      listTitle: "Authors List",
      welcomeMessage: "Manage your authors here",
      listItems: result.rows,
    });
  } catch (error) {
    console.error("Error fetching authors:", error);
    res.status(500).send("Unable to load authors.");
  }
});

app.get("/admin/authors/add", (req, res) => {
  res.render(__dirname + "/views/author-new.ejs", {
    listTitle: "Add New Author",
    welcomeMessage: "New author form",
  });
});

app.post("/admin/authors/add-author", async (req, res) => {
  const { author_name } = req.body;
  try {
    await db.query("INSERT INTO authors (author_name) VALUES ($1)", [author_name?.trim()]);
    res.redirect("/admin/authors");
  } catch (err) {
    console.error("Error adding author:", err);
    res.status(500).send("Error adding author.");
  }
});

app.get("/admin/authors/edit/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await db.query("SELECT * FROM authors WHERE author_id = $1", [id]);
    res.render(__dirname + "/views/author-edit.ejs", {
      listTitle: "Edit Author Information",
      welcomeMessage: "Edit authors form",
      items: result.rows,
    });
  } catch (error) {
    console.error("Error loading author:", error);
    res.status(500).send("Unable to load author.");
  }
});

app.post("/admin/authors/edit-author/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { author_name } = req.body;
  try {
    await db.query("UPDATE authors SET author_name = $1 WHERE author_id = $2", [
      author_name?.trim(),
      id,
    ]);
    res.redirect("/admin/authors");
  } catch (err) {
    console.error("Error updating author:", err);
    res.status(500).send("Error updating author.");
  }
});

app.post("/admin/authors/delete-author", async (req, res) => {
  const id = req.body.delete_author_id;
  try {
    await db.query("DELETE FROM authors WHERE author_id = $1", [id]);
    res.redirect("/admin/authors");
  } catch (err) {
    console.error("Error deleting author:", err);
    res.status(500).send("Error deleting author.");
  }
});

/////////////////////////////////////////////////////////////////////////
// 404 FALLBACK & SERVER START
/////////////////////////////////////////////////////////////////////////

app.use((req, res) => {
  res.status(404).render(__dirname + "/views/404.ejs", {
    pageTitle: "No information found...",
  });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
