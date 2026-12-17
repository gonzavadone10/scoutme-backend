const jwt = require("jsonwebtoken");
const db = require("../db");

async function verificarToken(req, res, next) {
  const authorization = req.headers.authorization || "";
  const [tipo, token] = authorization.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({
      message: "Debés iniciar sesión",
    });
  }

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET no configurada");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    const [usuarios] = await db.query(
      "SELECT id, nombre_completo, email, rol FROM usuarios WHERE id = ?",
      [decoded.id]
    );

    if (usuarios.length === 0) {
      return res.status(401).json({
        message: "Usuario no válido",
      });
    }

    req.usuario = usuarios[0];
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        message: "Sesión inválida o vencida",
      });
    }

    console.error("Error al verificar autenticación:", error.message);

    return res.status(500).json({
      message: "Error interno del servidor",
    });
  }
}

function permitirRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        message: "Debés iniciar sesión",
      });
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        message: "No tenés permisos para acceder",
      });
    }

    next();
  };
}

module.exports = { verificarToken, permitirRoles };
