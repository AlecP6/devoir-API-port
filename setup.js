const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🚢 Configuration de l\'application Port de Plaisance Russell\n');

const questions = [
  {
    key: 'MONGODB_URI',
    question: 'URL MongoDB (défaut: mongodb://localhost:27017/russell-port): ',
    default: 'mongodb://localhost:27017/russell-port'
  },
  {
    key: 'JWT_SECRET',
    question: 'Secret JWT (laisser vide pour générer automatiquement): ',
    default: () => require('crypto').randomBytes(32).toString('hex')
  },
  {
    key: 'SESSION_SECRET',
    question: 'Secret de session (laisser vide pour générer automatiquement): ',
    default: () => require('crypto').randomBytes(32).toString('hex')
  },
  {
    key: 'PORT',
    question: 'Port de l\'application (défaut: 3000): ',
    default: '3000'
  },
  {
    key: 'NODE_ENV',
    question: 'Environnement (development/production) (défaut: development): ',
    default: 'development'
  }
];

const config = {};
let currentQuestion = 0;

function askQuestion() {
  if (currentQuestion >= questions.length) {
    createEnvFile();
    return;
  }

  const q = questions[currentQuestion];
  rl.question(q.question, (answer) => {
    if (!answer || answer.trim() === '') {
      config[q.key] = typeof q.default === 'function' ? q.default() : q.default;
    } else {
      config[q.key] = answer.trim();
    }
    currentQuestion++;
    askQuestion();
  });
}

function createEnvFile() {
  let envContent = '# Configuration de la base de données MongoDB\n';
  envContent += `MONGODB_URI=${config.MONGODB_URI}\n\n`;
  envContent += '# Configuration JWT\n';
  envContent += `JWT_SECRET=${config.JWT_SECRET}\n\n`;
  envContent += '# Configuration Session\n';
  envContent += `SESSION_SECRET=${config.SESSION_SECRET}\n\n`;
  envContent += '# Port de l\'application\n';
  envContent += `PORT=${config.PORT}\n\n`;
  envContent += '# Environnement\n';
  envContent += `NODE_ENV=${config.NODE_ENV}\n`;

  fs.writeFileSync('.env', envContent);

  console.log('\n✅ Fichier .env créé avec succès !');
  console.log('\n📝 Prochaines étapes :');
  console.log('1. Vérifiez le fichier .env');
  console.log('2. Démarrez MongoDB');
  console.log('3. Exécutez : npm run import-data');
  console.log('4. Démarrez l\'application : npm start');
  console.log('\n🚀 Bonne utilisation !\n');

  rl.close();
}

// Vérifier si .env existe déjà
if (fs.existsSync('.env')) {
  rl.question('⚠️  Un fichier .env existe déjà. Voulez-vous le remplacer ? (o/N): ', (answer) => {
    if (answer.toLowerCase() === 'o' || answer.toLowerCase() === 'oui') {
      askQuestion();
    } else {
      console.log('\n❌ Configuration annulée. Le fichier .env existant est conservé.\n');
      rl.close();
    }
  });
} else {
  askQuestion();
}

