import express from 'express';
import bodyParser from 'body-parser';
import axios from 'axios';

const app = express();
const port = 3000;

const API_URL = "https://collectionapi.metmuseum.org/public/collection";

app.set('view engine', 'ejs');
app.set('views', 'views');

app.use(express.static('public'));
app.use(bodyParser.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.render("index.ejs", {
    message: "Waiting for data... Enter an Object ID (e.g., 437133) or click a route button.",
    artwork: null,
    summary: null,
    error: null,
  });
});

// Get all object IDs (summarized so the browser doesn't freeze)
app.post("/get-objects", async (req, res) => {
  try {
    const result = await axios.get(`${API_URL}/v1/objects`);
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: {
        title: "All Collection Objects",
        total: result.data.total,
        sampleIds: result.data.objectIDs.slice(0, 20),
      },
      error: null,
    });
  } catch (error) {
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: error.response?.data?.message || error.message,
    });
  }
});

// Get objects by Department ID (Department 1 = American Decorative Arts)
app.post("/get-departmentIds", async (req, res) => {
  try {
    const result = await axios.get(`${API_URL}/v1/objects?departmentIds=1`);
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: {
        title: "Department 1 (American Decorative Arts)",
        total: result.data.total,
        sampleIds: result.data.objectIDs.slice(0, 20),
      },
      error: null,
    });
  } catch (error) {
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: error.response?.data?.message || error.message,
    });
  }
});

// Get objects updated after Metadata Date (Example: 2018-10-22)
app.post("/get-metadataDate", async (req, res) => {
  try {
    const result = await axios.get(`${API_URL}/v1/objects?metadataDate=2018-10-22`);
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: {
        title: "Objects Updated Since 2018-10-22",
        total: result.data.total,
        sampleIds: result.data.objectIDs.slice(0, 20),
      },
      error: null,
    });
  } catch (error) {
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: error.response?.data?.message || error.message,
    });
  }
});

// Get specific object by ID (Format: 0-9, example: 437133)
app.post("/get-object", async (req, res) => {
  const searchId = req.body.objectID?.trim();

  if (!searchId) {
    return res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: "Please enter a valid numeric Object ID (for example: 437133).",
    });
  }

  try {
    const result = await axios.get(`${API_URL}/v1/objects/${encodeURIComponent(searchId)}`);
    res.render("index.ejs", {
      message: null,
      artwork: result.data,
      summary: null,
      error: null,
    });
  } catch (error) {
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: error.response?.data?.message || `No object found for ID "${searchId}".`,
    });
  }
});

// Search artworks using the v1.1 paginated search endpoint
app.post("/search", async (req, res) => {
  const query = req.body.searchQuery?.trim();

  if (!query) {
    return res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: "Please enter a keyword or artist name to search (for example: Van Gogh).",
    });
  }

  try {
    const result = await axios.get(`${API_URL}/v1.1/search`, {
      params: {
        q: query,
        hasImages: true,
        limit: 20,
      },
    });

    if (!result.data.objectIDs || result.data.objectIDs.length === 0) {
      return res.render("index.ejs", {
        message: null,
        artwork: null,
        summary: null,
        error: `No artworks with images matched "${query}".`,
      });
    }

    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: {
        title: `Search Results for "${query}" (v1.1 Paginated)`,
        total: result.data.total,
        sampleIds: result.data.objectIDs,
      },
      error: null,
    });
  } catch (error) {
    res.render("index.ejs", {
      message: null,
      artwork: null,
      summary: null,
      error: error.response?.data?.message || error.message,
    });
  }
});

app.use((req, res) => {
  res.status(404).render("404", { pageTitle: "No object found..." });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
