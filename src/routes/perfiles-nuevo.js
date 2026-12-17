const express = require("express");
const router = express.Router();
const db = require("../db");
const { verificarToken, permitirRoles } = require("../middleware/auth");

router.get("/", async (req, res) => {
  try {
    const [perfiles] = await db.query(`
      SELECT 
        perfiles.id AS perfil_id,
        perfiles.usuario_id,
        usuarios.nombre_completo,
        usuarios.rol,
        usuarios.es_demo,
        perfiles.edad,
        perfiles.posicion,
        perfiles.club,
        perfiles.pie_habil,
        perfiles.biografia,
        perfiles.estado_fisico,
        COALESCE(SUM(estadisticas.goles), 0) AS goles,
        COALESCE(SUM(estadisticas.asistencias), 0) AS asistencias,
        COALESCE(SUM(estadisticas.minutos), 0) AS minutos
      FROM perfiles
      INNER JOIN usuarios ON perfiles.usuario_id = usuarios.id
      LEFT JOIN estadisticas ON perfiles.id = estadisticas.perfil_id
      GROUP BY 
        perfiles.id,
        perfiles.usuario_id,
        usuarios.nombre_completo,
        usuarios.rol,
        usuarios.es_demo,
        perfiles.edad,
        perfiles.posicion,
        perfiles.club,
        perfiles.pie_habil,
        perfiles.biografia,
        perfiles.estado_fisico
      ORDER BY perfiles.id DESC
    `);

    res.json(perfiles);
  } catch (error) {
    console.error("Error al obtener perfiles:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

router.get("/:usuarioId", async (req, res) => {
  try {
    const { usuarioId } = req.params;

    const [perfiles] = await db.query(
      "SELECT * FROM perfiles WHERE usuario_id = ?",
      [usuarioId]
    );

    if (perfiles.length === 0) {
      return res.status(404).json({
        message: "Perfil no encontrado",
      });
    }

    res.json(perfiles[0]);
  } catch (error) {
    console.error("Error al obtener perfil:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

router.post("/", verificarToken, permitirRoles("Jugador", "Admin"), async (req, res) => {
  try {
    const {
      usuarioId,
      edad,
      posicion,
      club,
      pieHabil,
      biografia,
      estadoFisico,
      nacionalidad,
      altura,
      peso,
    } = req.body;

    if (!usuarioId) {
      return res.status(400).json({
        message: "El usuario es obligatorio",
      });
    }

    if (!Number.isSafeInteger(Number(usuarioId)) || Number(usuarioId) <= 0) {
      return res.status(400).json({
        message: "Usuario inválido",
      });
    }

    if (req.usuario.rol !== "Admin" && Number(usuarioId) !== Number(req.usuario.id)) {
      return res.status(403).json({
        message: "No podés crear el perfil de otro usuario",
      });
    }

    const [exists] = await db.query(
      "SELECT * FROM perfiles WHERE usuario_id = ?",
      [usuarioId]
    );

    if (exists.length > 0) {
      return res.status(409).json({
        message: "El usuario ya tiene un perfil creado",
      });
    }

    await db.query(
      `INSERT INTO perfiles 
      (usuario_id, edad, posicion, club, pie_habil, biografia, estado_fisico, nacionalidad, altura, peso)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        usuarioId,
        edad,
        posicion,
        club,
        pieHabil,
        biografia,
        estadoFisico || "No informado",
        nacionalidad || null,
        altura === "" || altura == null ? null : altura,
        peso === "" || peso == null ? null : peso,
      ]
    );

    res.status(201).json({
      message: "Perfil creado correctamente",
    });
  } catch (error) {
    console.error("Error al crear perfil:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

router.put("/:usuarioId", verificarToken, permitirRoles("Jugador", "Admin"), async (req, res) => {
  try {
    const { usuarioId } = req.params;

    if (!Number.isSafeInteger(Number(usuarioId)) || Number(usuarioId) <= 0) {
      return res.status(400).json({
        message: "Usuario inválido",
      });
    }

    if (req.usuario.rol !== "Admin" && Number(usuarioId) !== Number(req.usuario.id)) {
      return res.status(403).json({
        message: "No podés modificar el perfil de otro usuario",
      });
    }
    const {
      edad,
      posicion,
      club,
      pieHabil,
      biografia,
      estadoFisico,
      nacionalidad,
      altura,
      peso,
    } = req.body;

    await db.query(
      `UPDATE perfiles 
       SET edad = ?, posicion = ?, club = ?, pie_habil = ?, biografia = ?, estado_fisico = ?,
           nacionalidad = ?, altura = ?, peso = ?
       WHERE usuario_id = ?`,
      [
        edad,
        posicion,
        club,
        pieHabil,
        biografia,
        estadoFisico || "No informado",
        nacionalidad || null,
        altura === "" || altura == null ? null : altura,
        peso === "" || peso == null ? null : peso,
        usuarioId,
      ]
    );

    res.json({
      message: "Perfil actualizado correctamente",
    });
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

router.delete("/:usuarioId", verificarToken, permitirRoles("Jugador", "Admin"), async (req, res) => {
  try {
    const { usuarioId } = req.params;

    if (!Number.isSafeInteger(Number(usuarioId)) || Number(usuarioId) <= 0) {
      return res.status(400).json({
        message: "Usuario inválido",
      });
    }

    if (req.usuario.rol !== "Admin" && Number(usuarioId) !== Number(req.usuario.id)) {
      return res.status(403).json({
        message: "No podés eliminar el perfil de otro usuario",
      });
    }

    await db.query("DELETE FROM perfiles WHERE usuario_id = ?", [usuarioId]);

    res.json({
      message: "Perfil eliminado correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar perfil:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

module.exports = router;