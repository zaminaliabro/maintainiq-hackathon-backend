import "dotenv/config"; // ⚠️ ye SABSE PEHLE import hona chahiye, taake env vars baaki imports se pehle load ho jayein
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/Authroutes.js";
import assetRoutes from "./routes/Assetroutes .js";
import issueRoutes from "./routes/Issueroutes.js";

connectDB();

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173", // Vite frontend ka address
    credentials: true,
  }),
);
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/issues", issueRoutes);

app.get("/", (req, res) => {
  res.send("Heacton backend chal raha hai ✅");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server chal raha hai: http://localhost:${PORT}`);
});