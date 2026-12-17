const express = require("express");
const router = express.Router();
const db = require("../db");
const { rateLimit } = require("express-rate-limit");

const limitarContacto = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message: "Demasiados mensajes. Intentá nuevamente en 15 minutos."
  }
});

router.post("/", limitarContacto, async (req, res) => {
  try {
    const { nombre, email, asunto, mensaje } = req.body || {};

    const campos = { nombre, email, asunto, mensaje };

    if (Object.values(campos).some(
      valor => typeof valor !== "string" || !valor.trim()
    )) {
      return res.status(400).json({
        message: "Todos los campos deben contener texto válido",
      });
    }

    const nombreLimpio = nombre.trim();
    const emailLimpio = email.trim().toLowerCase();
    const asuntoLimpio = asunto.trim();
    const mensajeLimpio = mensaje.trim();

    if (
      nombreLimpio.length > 100 ||
      emailLimpio.length > 100 ||
      asuntoLimpio.length > 150 ||
      mensajeLimpio.length > 2000
    ) {
      return res.status(400).json({
        message: "Uno o más campos superan la longitud permitida",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpio)) {
      return res.status(400).json({
        message: "Ingresá un correo electrónico válido",
      });
    }

    await db.query(
      "INSERT INTO contactos (nombre, email, asunto, mensaje) VALUES (?, ?, ?, ?)",
      [nombreLimpio, emailLimpio, asuntoLimpio, mensajeLimpio]
    );

    res.json({
      message: "Mensaje enviado correctamente",
    });
  } catch (error) {
    console.error("Error en contacto:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

module.exports = router;