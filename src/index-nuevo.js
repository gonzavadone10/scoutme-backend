const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

const authRoutes = require("./routes/auth-nuevo");
const perfilesRoutes = require("./routes/perfiles-nuevo");
const contactoRoutes = require("./routes/contacto-nuevo");
const adminRoutes = require("./routes/admin-nuevo");
const estadisticasRoutes = require("./routes/estadisticas-nuevo");

const app = express();
const PORT = process.env.PORT || 4000;


app.use(
  cors({
    origin: [
      "https://67-207-92-67.sslip.io",
      "https://scoutmeweb.online",
      "https://www.scoutmeweb.online",
    ],
    credentials: true,
  })
);
app.use(helmet());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("ScoutMe API funcionando");
});

app.set("trust proxy", "loopback");

app.use("/api/auth", authRoutes);
app.use("/api/perfiles", perfilesRoutes);
app.use("/api/contact", contactoRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/estadisticas", estadisticasRoutes);


app.listen(PORT, "127.0.0.1", () => {
  console.log(`Servidor escuchando en http://127.0.0.1:${PORT}`);
});

