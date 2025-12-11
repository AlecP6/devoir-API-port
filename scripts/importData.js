require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const User = require('../models/User');
const Catway = require('../models/Catway');
const Reservation = require('../models/Reservation');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connecté');
  } catch (error) {
    console.error('Erreur de connexion:', error);
    process.exit(1);
  }
};

const importData = async () => {
  try {
    await connectDB();

    // Supprimer les données existantes
    console.log('Suppression des données existantes...');
    await User.deleteMany();
    await Catway.deleteMany();
    await Reservation.deleteMany();

    // Créer un utilisateur admin par défaut
    console.log('Création de l\'utilisateur admin...');
    await User.create({
      username: 'Administrateur',
      email: 'admin@russell-port.fr',
      password: 'admin123'
    });
    console.log('✓ Utilisateur admin créé (email: admin@russell-port.fr, mot de passe: admin123)');

    // Importer les catways
    console.log('\nImport des catways...');
    const catwaysPath = path.join(__dirname, '..', 'catways.json');
    if (fs.existsSync(catwaysPath)) {
      const catwaysData = JSON.parse(fs.readFileSync(catwaysPath, 'utf-8'));
      await Catway.insertMany(catwaysData);
      console.log(`✓ ${catwaysData.length} catways importés`);
    } else {
      console.log('⚠ Fichier catways.json non trouvé');
    }

    // Importer les réservations
    console.log('\nImport des réservations...');
    const reservationsPath = path.join(__dirname, '..', 'reservations.json');
    if (fs.existsSync(reservationsPath)) {
      const reservationsData = JSON.parse(fs.readFileSync(reservationsPath, 'utf-8'));
      await Reservation.insertMany(reservationsData);
      console.log(`✓ ${reservationsData.length} réservations importées`);
    } else {
      console.log('⚠ Fichier reservations.json non trouvé');
    }

    console.log('\n✓ Import terminé avec succès!');
    console.log('\nVous pouvez maintenant démarrer l\'application avec: npm start');
    console.log('Connectez-vous avec: admin@russell-port.fr / admin123');

    process.exit(0);
  } catch (error) {
    console.error('Erreur lors de l\'import:', error);
    process.exit(1);
  }
};

importData();

