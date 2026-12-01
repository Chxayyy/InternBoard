// Load variables from the .env file into process.env
require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Read JSON bodies sent by fetch() (limit size so huge requests are refused)
app.use(express.json({ limit: "20kb" }));

// Serve the public files (HTML, CSS, JS) to everyone
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`InternBoard running on http://localhost:${PORT}`);
});