import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const CUTOFF_HOUR = Number(process.env.CUTOFF_HOUR) || 9; // 9:00 AM

// -------------------- MONGODB CONNECTION --------------------

mongoose
  .connect(process.env.MONGO_URI as string)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => {
    console.error("MongoDB Error:", err);
    process.exit(1);
  });
  async function clearOldDataIfNewDay() {
    const today = new Date().toISOString().split("T")[0];
  
    try {
      const anyRecord = await Preference.findOne().lean();
  
      if (anyRecord && anyRecord.date !== today) {
        const result = await Preference.deleteMany({});
        console.log(`New day detected. Cleared ${result.deletedCount} old records.`);
      } else {
        console.log("Same day. No data cleared.");
      }
  
    } catch (err) {
      console.error("Error checking old data:", err);
    }
  }
// -------------------- SCHEMA --------------------

const preferenceSchema = new mongoose.Schema(
  {
    student_name: {
      type: String,
      default: "Anonymous",
    },
    department: {
      type: String,
      required: true,
    },
    year: {
      type: String,
      required: true,
    },
    choice: {
      type: String,
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate submissions per day
preferenceSchema.index(
  { department: 1, year: 1, student_name: 1, date: 1 },
  { unique: true }
);

const Preference = mongoose.model("Preference", preferenceSchema);

// -------------------- API ROUTES --------------------

// Config API
app.get("/api/config", (req, res) => {
  const now = new Date(
    new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
  );
  const isPastCutoff = now.getHours() >= CUTOFF_HOUR;

  res.json({
    cutoffHour: CUTOFF_HOUR,
    isPastCutoff,
    serverTime: now.toISOString(),
    dayOfWeek: now.getDay(), // 0=Sun
  });
});

// Submit Preference
app.post("/api/preferences", async (req, res) => {
  const { studentName, department, year, choice } = req.body;

  if (!department || !year || !choice) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const now = new Date();
  const date = now.toISOString().split("T")[0];

  if (now.getHours() >= CUTOFF_HOUR) {
    return res
      .status(400)
      .json({ error: "Cutoff time has passed for today." });
  }

  try {
    await Preference.findOneAndUpdate(
      {
        department,
        year,
        student_name: studentName || "Anonymous",
        date,
      },
      {
        choice,
      },
      {
        upsert: true,
        new: true,
      }
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Save Error:", error);
    res.status(500).json({ error: "Failed to save preference." });
  }
});

// Admin Login
app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;

  if (password === process.env.WARDEN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: "Invalid password" });
  }
});

// Stats API
app.get("/api/stats", async (req, res) => {
  const { password } = req.query;

  if (password !== process.env.WARDEN_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const date = new Date().toISOString().split("T")[0];

  try {
    // SUMMARY (for chart)
    const rawSummary = await Preference.aggregate([
      { $match: { date } },
      {
        $group: {
          _id: "$choice",
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = rawSummary.map(item => ({
      choice: item._id,
      count: item.count
    }));

    // DEPARTMENT-WISE
    const rawDept = await Preference.aggregate([
      { $match: { date } },
      {
        $group: {
          _id: {
            department: "$department",
            choice: "$choice",
          },
          count: { $sum: 1 },
        },
      },
    ]);

    const deptWise = rawDept.map(item => ({
      department: item._id.department,
      choice: item._id.choice,
      count: item.count
    }));

    // RAW SUBMISSIONS (for showing names)
    const submissions = await Preference.find({ date })
      .select("student_name department year choice")
      .lean();

    res.json({ summary, deptWise, submissions });

  } catch (error) {
    console.error("Stats Error:", error);
    res.status(500).json({ error: "Failed to fetch stats." });
  }
});

// -------------------- VITE SETUP --------------------

async function startServer() {
  await clearOldDataIfNewDay();
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }
  
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();