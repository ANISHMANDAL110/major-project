// CLI for clearing all data from Firebase Realtime Database
const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://stock-chart-app-42d80-default-rtdb.firebaseio.com"
});
const db = admin.database();

const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

console.log('⚠️  This will delete ALL data in your Firebase Realtime Database!');
rl.question('Type YES to confirm: ', answer => {
  if (answer === 'YES') {
    db.ref('/').remove()
      .then(() => {
        console.log('✅ All data deleted from Firebase Realtime Database.');
        process.exit(0);
      })
      .catch(err => {
        console.error('Error clearing database:', err);
        process.exit(1);
      });
  } else {
    console.log('Aborted. No data was deleted.');
    process.exit(0);
  }
});
