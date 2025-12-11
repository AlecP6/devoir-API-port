const express = require('express');
const router = express.Router();
const Catway = require('../models/Catway');
const Reservation = require('../models/Reservation');
const { checkAuth } = require('../middleware/auth');

// Toutes les routes nécessitent une authentification
router.use(checkAuth);

// GET /catways - Liste tous les catways
router.get('/', async (req, res) => {
  try {
    const catways = await Catway.find().sort({ catwayNumber: 1 });

    res.json({
      success: true,
      data: catways,
      count: catways.length
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des catways:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// GET /catways/:id - Détails d'un catway
router.get('/:id', async (req, res) => {
  try {
    const catway = await Catway.findOne({ catwayNumber: parseInt(req.params.id) });

    if (!catway) {
      return res.status(404).json({
        success: false,
        message: 'Catway non trouvé'
      });
    }

    res.json({
      success: true,
      data: catway
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du catway:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// POST /catways - Créer un catway
router.post('/', async (req, res) => {
  try {
    const { catwayNumber, catwayType, catwayState } = req.body;

    // Validation basique
    if (!catwayNumber || !catwayType) {
      return res.status(400).json({
        success: false,
        message: 'Le numéro et le type de catway sont requis'
      });
    }

    // Vérifier si le numéro existe déjà
    const existingCatway = await Catway.findOne({ catwayNumber });
    if (existingCatway) {
      return res.status(400).json({
        success: false,
        message: 'Ce numéro de catway existe déjà'
      });
    }

    // Créer le catway
    const catway = await Catway.create({
      catwayNumber,
      catwayType,
      catwayState: catwayState || 'bon état'
    });

    res.status(201).json({
      success: true,
      message: 'Catway créé avec succès',
      data: catway
    });
  } catch (error) {
    console.error('Erreur lors de la création du catway:', error);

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

// PUT /catways/:id - Modifier un catway (seulement l'état)
router.put('/:id', async (req, res) => {
  try {
    const { catwayState } = req.body;

    if (!catwayState) {
      return res.status(400).json({
        success: false,
        message: 'L\'état du catway est requis'
      });
    }

    const catway = await Catway.findOne({ catwayNumber: parseInt(req.params.id) });

    if (!catway) {
      return res.status(404).json({
        success: false,
        message: 'Catway non trouvé'
      });
    }

    // Seul l'état peut être modifié
    catway.catwayState = catwayState;
    await catway.save();

    res.json({
      success: true,
      message: 'Catway modifié avec succès',
      data: catway
    });
  } catch (error) {
    console.error('Erreur lors de la modification du catway:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

// DELETE /catways/:id - Supprimer un catway
router.delete('/:id', async (req, res) => {
  try {
    const catwayNumber = parseInt(req.params.id);

    // Vérifier s'il y a des réservations pour ce catway
    const reservations = await Reservation.find({ catwayNumber });
    if (reservations.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer ce catway car il a des réservations associées'
      });
    }

    const catway = await Catway.findOneAndDelete({ catwayNumber });

    if (!catway) {
      return res.status(404).json({
        success: false,
        message: 'Catway non trouvé'
      });
    }

    res.json({
      success: true,
      message: 'Catway supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du catway:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
});

module.exports = router;

