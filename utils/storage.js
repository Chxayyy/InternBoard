// Helpers to read and write the JSON files in the data/ folder.
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");

// Returns the array stored in a JSON file, or [] if the file does not exist yet.
function readJson(fileName) {
  const filePath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  const text = fs.readFileSync(filePath, "utf8");
  const data = JSON.parse(text);
  return Array.isArray(data) ? data : [];
}

// Saves an array to a JSON file (creates the data/ folder if needed).
function writeJson(fileName, data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const filePath = path.join(DATA_DIR, fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

module.exports = { readJson, writeJson };