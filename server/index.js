const express = require("express");
const cors = require("cors");
const { GoogleSpreadsheet } = require("google-spreadsheet");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// Load credentials from .env only
let credentials;
if (process.env.GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON_BASE64) {
  credentials = JSON.parse(
    Buffer.from(
      process.env.GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON_BASE64,
      "base64"
    ).toString("utf8")
  );
} else if (
  process.env.GOOGLE_SHEETS_CLIENT_EMAIL &&
  process.env.GOOGLE_SHEETS_PRIVATE_KEY
) {
  credentials = {
    type: "service_account",
    client_email: process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
    private_key: process.env.GOOGLE_SHEETS_PRIVATE_KEY.replace(/\\n/g, "\n"),
  };
} else {
  throw new Error("Google Sheets credentials not found in .env");
}

const SHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
const SHEET_NAME = process.env.GOOGLE_SHEETS_SHEET_NAME;

console.log("Configuration loaded:");
console.log("SHEET_ID:", SHEET_ID);
console.log("SHEET_NAME:", SHEET_NAME);
console.log("CLIENT_EMAIL:", process.env.GOOGLE_SHEETS_CLIENT_EMAIL);

// Test endpoint to verify configuration
app.get("/test", (req, res) => {
  res.json({
    message: "Server is running",
    config: {
      sheetId: SHEET_ID,
      sheetName: SHEET_NAME,
      clientEmail: process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
    },
  });
});

// Demo endpoint with mock data to test client integration
app.get("/rows-demo", (req, res) => {
  const mockData = {
    rows: [
      { Name: "John Doe", Age: "30", City: "New York" },
      { Name: "Jane Smith", Age: "25", City: "Los Angeles" },
      { Name: "Bob Johnson", Age: "35", City: "Chicago" },
    ],
    headers: ["Name", "Age", "City"],
  };
  res.json(mockData);
});

app.get("/rows", async (req, res) => {
  console.log("API /rows called");
  try {
    console.log("Connecting to Google Sheets...");
    const doc = new GoogleSpreadsheet(SHEET_ID);
    await doc.useServiceAccountAuth(credentials);
    console.log("Authentication successful");

    await doc.loadInfo();
    console.log("Document info loaded. Title:", doc.title);
    console.log("Available sheets:", Object.keys(doc.sheetsByTitle));

    const sheet = doc.sheetsByTitle[SHEET_NAME];
    if (!sheet) {
      throw new Error(
        `Sheet "${SHEET_NAME}" not found. Available sheets: ${Object.keys(
          doc.sheetsByTitle
        ).join(", ")}`
      );
    }

    await sheet.loadHeaderRow();
    const rows = await sheet.getRows();
    const headers = sheet.headerValues || [];

    // sanitize headers: replace spaces and dots with underscores and ensure uniqueness
    const sanitize = (h) => String(h).replace(/[ .]/g, "_");
    const used = Object.create(null);
    const headerMap = {}; // original -> sanitized
    const sanitizedHeaders = headers.map((h) => {
      const base = sanitize(h);
      let s = base;
      if (used[s]) {
        used[s] += 1;
        s = `${base}_${used[s]}`;
      } else {
        used[s] = 1;
      }
      headerMap[h] = s;
      return s;
    });

    // map rows to sanitized keys
    const data = rows.map((row) => {
      const obj = {};
      headers.forEach((orig) => {
        const key = headerMap[orig];
        obj[key] = row[orig] != null ? row[orig] : "";
      });
      // preserve row number for updates if available
      obj.__rowNumber =
        row._rowNumber ||
        row.rowNumber ||
        (row._rawData && row._rawData.__row) ||
        null;
      return obj;
    });

    // Return sanitized headers and sanitized row data
    res.json({ rows: data, headers: sanitizedHeaders });
  } catch (e) {
    console.error("Error in /rows endpoint: full error:", e);
    // If the error has a response (from Google API), include status and body
    if (e && e.response) {
      try {
        console.error("Error response status:", e.response.status);
        console.error("Error response data:", e.response.data || e.response);
      } catch (inner) {
        console.error("Failed reading error.response:", inner);
      }
    }
    res.status(500).json({
      error: e.message,
      details: e.response ? e.response.data : undefined,
    });
  }
});

// Accept a new row from the client. Body: { value: Record<string,string> }
app.post("/rows", async (req, res) => {
  try {
    const incoming = req.body && req.body.value;
    if (!incoming || typeof incoming !== "object") {
      return res.status(400).json({ error: "Missing value payload" });
    }

    const doc = new GoogleSpreadsheet(SHEET_ID);
    await doc.useServiceAccountAuth(credentials);
    await doc.loadInfo();

    const sheet = doc.sheetsByTitle[SHEET_NAME];
    if (!sheet) {
      return res
        .status(400)
        .json({ error: `Sheet \"${SHEET_NAME}\" not found` });
    }

    // Ensure header row is loaded
    await sheet.loadHeaderRow();
    const headers = sheet.headerValues || [];

    // Build mapping sanitized -> original header
    const sanitize = (h) => String(h).replace(/[ .]/g, "_");
    const sanitizedToOriginal = {};
    for (const h of headers) {
      sanitizedToOriginal[sanitize(h)] = h;
    }

    // Map incoming (sanitized keys) -> original header names
    const rowToAdd = {};
    for (const sKey of Object.keys(incoming)) {
      const orig = sanitizedToOriginal[sKey];
      if (orig) {
        rowToAdd[orig] = incoming[sKey] ?? "";
      } else {
        // If client sent a key that's not in headers, add it as-is (best-effort)
        rowToAdd[sKey] = incoming[sKey] ?? "";
      }
    }

    // Duplicate detection: fetch a small set of rows and check for exact match on provided fields
    const existingRows = await sheet.getRows();
    const isDuplicate = existingRows.some((r) => {
      for (const orig of Object.keys(rowToAdd)) {
        // compare as strings
        const existingVal = (r[orig] ?? "").toString().trim();
        const newVal = (rowToAdd[orig] ?? "").toString().trim();
        if (existingVal !== newVal) return false;
      }
      return true;
    });

    if (isDuplicate) {
      return res.status(400).json({ error: "Duplicate row exists" });
    }

    // Append row (sheet.addRow will accept object keyed by header names)
    const added = await sheet.addRow(rowToAdd);

    // Return success with basic info
    return res
      .status(201)
      .json({
        ok: true,
        rowNumber: added._rowNumber || added.rowNumber || null,
      });
  } catch (err) {
    console.error("Error in POST /rows:", err);
    if (err && err.response) {
      try {
        console.error("Error response status:", err.response.status);
        console.error(
          "Error response data:",
          err.response.data || err.response
        );
      } catch (inner) {
        console.error("Failed reading error.response:", inner);
      }
    }
    return res
      .status(500)
      .json({
        error: err.message,
        details: err.response ? err.response.data : undefined,
      });
  }
});

// Update a row by its sheet row number: PATCH /rows/:rowNumber
app.patch("/rows/:rowNumber", async (req, res) => {
  try {
    const rn = Number(req.params.rowNumber);
    if (!rn) return res.status(400).json({ error: "Invalid row number" });
    const incoming = req.body && req.body.value;
    if (!incoming || typeof incoming !== "object") {
      return res.status(400).json({ error: "Missing value payload" });
    }

    const doc = new GoogleSpreadsheet(SHEET_ID);
    await doc.useServiceAccountAuth(credentials);
    await doc.loadInfo();
    const sheet = doc.sheetsByTitle[SHEET_NAME];
    if (!sheet)
      return res
        .status(400)
        .json({ error: `Sheet \"${SHEET_NAME}\" not found` });

    const rows = await sheet.getRows();
    const target = rows.find(
      (r) => (r._rowNumber || r.rowNumber) === rn || Number(r._rowNumber) === rn
    );
    if (!target) return res.status(404).json({ error: "Row not found" });

    // Map sanitized keys -> original headers
    await sheet.loadHeaderRow();
    const headers = sheet.headerValues || [];
    const sanitize = (h) => String(h).replace(/[ .]/g, "_");
    const sanitizedToOriginal = {};
    for (const h of headers) sanitizedToOriginal[sanitize(h)] = h;

    for (const sKey of Object.keys(incoming)) {
      const orig = sanitizedToOriginal[sKey] || sKey;
      target[orig] = incoming[sKey];
    }
    await target.save();
    return res.json({ ok: true });
  } catch (err) {
    console.error("Error in PATCH /rows/:rowNumber", err);
    return res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
