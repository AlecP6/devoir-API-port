const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const Catway = require('../models/Catway');
const { checkAuth } = require('../middleware/auth');

// Toutes les routes nécessitent une authentification
router.use(checkAuth);

// GET /catways/:id/reservations - Liste des réservations d'un catway
router.get('/:id/reservations', async (req, res) => {
  try {
    const catwayNumber = parseInt(req.params.id);

    // Vérifier que le catway existe
    const catway = await Catway.findOne({ catwayNumber });
    if (!catway) {
      return res.status(404).json({
        success: false,
        message: 'Catway non trouvé'
      });
    }

    const reservations = await Reservation.find({ catwayNumber }).sort({ startDate: -1 });

    res.json({
      success: true,
      data: reservations,
      count: reservations.length,
      catway: catway
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des réservations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// GET /catways/:id/reservations/:idReservation - Détails d'une réservation
router.get('/:id/reservations/:idReservation', async (req, res) => {
  try {
    const catwayNumber = parseInt(req.params.id);
    const reservationId = req.params.idReservation;

    const reservation = await Reservation.findOne({
      _id: reservationId,
      catwayNumber: catwayNumber
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée'
      });
    }

    res.json({
      success: true,
      data: reservation
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la réservation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// POST /catways/:id/reservations - Créer une réservation
router.post('/:id/reservations', async (req, res) => {
  try {
    const catwayNumber = parseInt(req.params.id);
    const { clientName, boatName, startDate, endDate } = req.body;

    // Validation basique
    if (!clientName || !boatName || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs sont requis'
      });
    }

    // Vérifier que le catway existe
    const catway = await Catway.findOne({ catwayNumber });
    if (!catway) {
      return res.status(404).json({
        success: false,
        message: 'Catway non trouvé'
      });
    }

    // Vérifier les dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'La date de fin doit être postérieure à la date de début'
      });
    }

    // Vérifier les conflits de réservation
    const conflictingReservation = await Reservation.findOne({
      catwayNumber,
      $or: [
        // La nouvelle réservation commence pendant une réservation existante
        { startDate: { $lte: start }, endDate: { $gte: start } },
        // La nouvelle réservation se termine pendant une réservation existante
        { startDate: { $lte: end }, endDate: { $gte: end } },
        // La nouvelle réservation englobe une réservation existante
        { startDate: { $gte: start }, endDate: { $lte: end } }
      ]
    });

    if (conflictingReservation) {
      return res.status(400).json({
        success: false,
        message: 'Ce catway est déjà réservé pour cette période'
      });
    }

    // Créer la réservation
    const reservation = await Reservation.create({
      catwayNumber,
      clientName,
      boatName,
      startDate: start,
      endDate: end
    });

    res.status(201).json({
      success: true,
      message: 'Réservation créée avec succès',
      data: reservation
    });
  } catch (error) {
    console.error('Erreur lors de la création de la réservation:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: Object.values(error.errors).map(e => e.message)
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// PUT /catways/:id/reservations/:idReservation - Modifier une réservation
router.put('/:id/reservations/:idReservation', async (req, res) => {
  try {
    const catwayNumber = parseInt(req.params.id);
    const reservationId = req.params.idReservation;
    const { clientName, boatName, startDate, endDate } = req.body;

    const reservation = await Reservation.findOne({
      _id: reservationId,
      catwayNumber: catwayNumber
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée'
      });
    }

    // Mettre à jour les champs
    if (clientName) reservation.clientName = clientName;
    if (boatName) reservation.boatName = boatName;

    // Si les dates sont modifiées, vérifier les conflits
    if (startDate || endDate) {
      const newStartDate = startDate ? new Date(startDate) : reservation.startDate;
      const newEndDate = endDate ? new Date(endDate) : reservation.endDate;

      if (newEndDate <= newStartDate) {
        return res.status(400).json({
          success: false,
          message: 'La date de fin doit être postérieure à la date de début'
        });
      }

      // Vérifier les conflits (sauf avec cette réservation)
      const conflictingReservation = await Reservation.findOne({
        catwayNumber,
        _id: { $ne: reservationId },
        $or: [
          { startDate: { $lte: newStartDate }, endDate: { $gte: newStartDate } },
          { startDate: { $lte: newEndDate }, endDate: { $gte: newEndDate } },
          { startDate: { $gte: newStartDate }, endDate: { $lte: newEndDate } }
        ]
      });

      if (conflictingReservation) {
        return res.status(400).json({
          success: false,
          message: 'Ce catway est déjà réservé pour cette période'
        });
      }

      reservation.startDate = newStartDate;
      reservation.endDate = newEndDate;
    }

    await reservation.save();

    res.json({
      success: true,
      message: 'Réservation modifiée avec succès',
      data: reservation
    });
  } catch (error) {
    console.error('Erreur lors de la modification de la réservation:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: Object.values(error.errors).map(e => e.message)
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// DELETE /catways/:id/reservations/:idReservation - Supprimer une réservation
router.delete('/:id/reservations/:idReservation', async (req, res) => {
  try {
    const catwayNumber = parseInt(req.params.id);
    const reservationId = req.params.idReservation;

    const reservation = await Reservation.findOneAndDelete({
      _id: reservationId,
      catwayNumber: catwayNumber
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Réservation non trouvée'
      });
    }

    res.json({
      success: true,
      message: 'Réservation supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de la réservation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

module.exports = router;

