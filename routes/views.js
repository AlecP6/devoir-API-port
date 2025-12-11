const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/auth');
const User = require('../models/User');
const Catway = require('../models/Catway');
const Reservation = require('../models/Reservation');

// Page d'accueil (login)
router.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('index', { error: null });
});

// Traitement du formulaire de connexion
router.post('/', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !(await user.comparePassword(password))) {
      return res.render('index', {
        error: 'Email ou mot de passe incorrect'
      });
    }

    req.session.userId = user._id;
    req.session.email = user.email;
    req.session.username = user.username;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Erreur login:', error);
    res.render('index', {
      error: 'Erreur lors de la connexion'
    });
  }
});

// Déconnexion (vue web)
router.get('/logout-web', (req, res) => {
  req.session.destroy((err) => {
    res.redirect('/');
  });
});

// Dashboard
router.get('/dashboard', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const activeReservations = await Reservation.findActive().populate('catwayNumber');

    res.render('dashboard', {
      user,
      activeReservations,
      currentDate: new Date().toLocaleDateString('fr-FR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    });
  } catch (error) {
    console.error('Erreur dashboard:', error);
    res.redirect('/');
  }
});

// Gestion des catways
router.get('/catways', isAuthenticated, async (req, res) => {
  try {
    const catways = await Catway.find().sort({ catwayNumber: 1 });
    res.render('catways/list', { catways });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/dashboard');
  }
});

router.get('/catways/new', isAuthenticated, (req, res) => {
  res.render('catways/form', { catway: null, error: null });
});

router.get('/catways/:id', isAuthenticated, async (req, res) => {
  try {
    const catway = await Catway.findOne({ catwayNumber: parseInt(req.params.id) });
    if (!catway) {
      return res.redirect('/catways');
    }
    res.render('catways/detail', { catway });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/catways');
  }
});

router.get('/catways/:id/edit', isAuthenticated, async (req, res) => {
  try {
    const catway = await Catway.findOne({ catwayNumber: parseInt(req.params.id) });
    if (!catway) {
      return res.redirect('/catways');
    }
    res.render('catways/form', { catway, error: null });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/catways');
  }
});

// Gestion des réservations
router.get('/reservations', isAuthenticated, async (req, res) => {
  try {
    const reservations = await Reservation.find().sort({ startDate: -1 });
    res.render('reservations/list', { reservations });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/dashboard');
  }
});

router.get('/reservations/new', isAuthenticated, async (req, res) => {
  try {
    const catways = await Catway.find().sort({ catwayNumber: 1 });
    res.render('reservations/form', { reservation: null, catways, error: null });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/reservations');
  }
});

router.get('/reservations/:id', isAuthenticated, async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.redirect('/reservations');
    }
    res.render('reservations/detail', { reservation });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/reservations');
  }
});

router.get('/reservations/:id/edit', isAuthenticated, async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    const catways = await Catway.find().sort({ catwayNumber: 1 });
    if (!reservation) {
      return res.redirect('/reservations');
    }
    res.render('reservations/form', { reservation, catways, error: null });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/reservations');
  }
});

// Gestion des utilisateurs
router.get('/users-manage', isAuthenticated, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.render('users/list', { users });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/dashboard');
  }
});

router.get('/users-manage/new', isAuthenticated, (req, res) => {
  res.render('users/form', { user: null, error: null });
});

router.get('/users-manage/:id', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.redirect('/users-manage');
    }
    res.render('users/detail', { user });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/users-manage');
  }
});

router.get('/users-manage/:id/edit', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.redirect('/users-manage');
    }
    res.render('users/form', { user, error: null });
  } catch (error) {
    console.error('Erreur:', error);
    res.redirect('/users-manage');
  }
});

// Documentation API
router.get('/api-docs', (req, res) => {
  res.render('api-docs');
});

module.exports = router;

