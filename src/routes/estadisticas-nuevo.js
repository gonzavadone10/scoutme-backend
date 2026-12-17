const express = require("express");
const router = express.Router();
const db = require("../db");
const { verificarToken, permitirRoles } = require("../middleware/auth");

router.get("/:perfilId", async (req, res) => {
  try {
    const { perfilId } = req.params;

    const [estadisticas] = await db.query(
      "SELECT * FROM estadisticas WHERE perfil_id = ? ORDER BY id DESC",
      [perfilId]
    );

    res.json(estadisticas);
  } catch (error) {
    console.error("Error al obtener estadísticas:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
});

router.post("/", verificarToken, permitirRoles("Jugador", "Admin"), async (req, res) => {
  try {
    const { perfilId, rival, partidos, goles, asistencias, minutos, tarjetas, fecha } = req.body;

    if (!Number.isSafeInteger(Number(perfilId)) || Number(perfilId) <= 0) {
      return res.status(400).json({ message: "Perfil inválido" });
    }

    const [perfiles] = await db.query(
      "SELECT usuario_id FROM perfiles WHERE id = ?",
      [perfilId]
    );

    if (perfiles.length === 0) {
      return res.status(404).json({ message: "Perfil no encontrado" });
    }

    if (
      req.usuario.rol !== "Admin" &&
      Number(perfiles[0].usuario_id) !== Number(req.usuario.id)
    ) {
      return res.status(403).json({
        message: "No podés agregar estadísticas a otro jugador"
      });
    }

    await db.query(
      `INSERT INTO estadisticas 
      (perfil_id, rival, partidos, goles, asistencias, minutos, tarjetas, fecha)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [perfilId, rival, partidos || 1, goles || 0, asistencias || 0, minutos || 0, tarjetas || null, fecha || null]
    );

    res.status(201).json({ message: "Estadística guardada correctamente" });
  } catch (error) {
    console.error("Error al guardar estadística:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
});


router.delete("/:id", verificarToken, permitirRoles("Jugador", "Admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({ message: "Estadística inválida" });
    }

    const [estadisticas] = await db.query(
      `SELECT p.usuario_id
       FROM estadisticas e
       INNER JOIN perfiles p ON e.perfil_id = p.id
       WHERE e.id = ?`,
      [id]
    );

    if (estadisticas.length === 0) {
      return res.status(404).json({ message: "Estadística no encontrada" });
    }

    if (
      req.usuario.rol !== "Admin" &&
      Number(estadisticas[0].usuario_id) !== Number(req.usuario.id)
    ) {
      return res.status(403).json({
        message: "No podés eliminar estadísticas de otro jugador"
      });
    }

    await db.query(
      "DELETE FROM estadisticas WHERE id = ?",
      [id]
    );

    res.json({
      message: "Estadística eliminada correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar estadística:", error);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
});

module.exports = router;