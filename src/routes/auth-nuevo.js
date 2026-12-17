const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Intentá nuevamente en 15 minutos." },
});
const db = require("../db");

const ROLES_PUBLICOS = ["Jugador", "Entrenador", "Scout"];

function generarToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET no configurada");
  }

  return jwt.sign(
    { id: user.id, role: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

function datosPublicos(user) {
  return {
    id: user.id,
    nombreCompleto: user.nombre_completo,
    email: user.email,
    role: user.rol,
  };
}

router.post("/register", async (req, res) => {
  try {
    const { nombreCompleto, email, password, role } = req.body || {};

    if (
      typeof nombreCompleto !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !nombreCompleto.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Todos los campos son obligatorios",
      });
    }

    const rol = role || "Jugador";

    if (!ROLES_PUBLICOS.includes(rol)) {
      return res.status(403).json({
        message: "Rol no permitido para el registro público",
      });
    }

    const correo = email.trim().toLowerCase();

    const [exists] = await db.query(
      "SELECT id FROM usuarios WHERE email = ?",
      [correo]
    );

    if (exists.length > 0) {
      return res.status(409).json({
        message: "El correo ya está registrado",
      });
    }

    const hash = await bcrypt.hash(password, 12);

    await db.query(
      "INSERT INTO usuarios (nombre_completo, email, password, rol) VALUES (?, ?, ?, ?)",
      [nombreCompleto.trim(), correo, hash, rol]
    );

    return res.status(201).json({
      message: "Usuario registrado correctamente",
    });
  } catch (error) {
    console.error("Error en registro:", error);
    return res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

router.post("/login", limitarLogin, async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email y contraseña obligatorios",
      });
    }

    const [users] = await db.query(
      "SELECT * FROM usuarios WHERE email = ? AND es_demo = 0",
      [email.trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Credenciales inválidas",
      });
    }

    const user = users[0];
    const almacenada = user.password;

    const esBcrypt =
      typeof almacenada === "string" &&
      /^\$2[aby]\$\d{2}\$/.test(almacenada);

    let valida = false;

    if (esBcrypt) {
      valida = await bcrypt.compare(password, almacenada);
    } else if (typeof almacenada === "string") {
      const ingresadaBuffer = Buffer.from(password);
      const guardadaBuffer = Buffer.from(almacenada);

      valida =
        ingresadaBuffer.length === guardadaBuffer.length &&
        crypto.timingSafeEqual(ingresadaBuffer, guardadaBuffer);
    }

    if (!valida) {
      return res.status(401).json({
        message: "Credenciales inválidas",
      });
    }

    // Migración progresiva de contraseñas antiguas a bcrypt.
    if (!esBcrypt) {
      const hash = await bcrypt.hash(password, 12);

      await db.query(
        "UPDATE usuarios SET password = ? WHERE id = ? AND password = ?",
        [hash, user.id, almacenada]
      );
    }

    return res.json({
      message: "Inicio de sesión exitoso",
      token: generarToken(user),
      user: datosPublicos(user),
    });
  } catch (error) {
    console.error("Error en login:", error);
    return res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

module.exports = router;
