// CLI for uploading a predicted dataset (predicted CSV for a symbol) to Firebase
const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://stock-chart-app-42d80-default-rtdb.firebaseio.com"
});
const db = admin.database();


async function uploadPredicted(symbol, model) {
  if (!model) {
    console.error('Model argument missing. Usage: node modules/predicted-upload.js <SYMBOL> <MODEL>');
    process.exit(1);
  }
  let filePath = path.join(__dirname, '..', 'predicted-data', `${symbol}-${model}-predicted.csv`);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(process.cwd(), 'data-uploader', 'predicted-data', `${symbol}-${model}-predicted.csv`);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
  }
  const results = [];
  await new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(require('csv-parser')())
      .on('data', (row) => {
        const date = row[''] || row[Object.keys(row)[0]];
        // Try all possible price columns
        let price = row.price !== undefined ? parseFloat(row.price) : NaN;
        if (isNaN(price) && row.Forecasted_Price !== undefined) price = parseFloat(row.Forecasted_Price);
        if (isNaN(price) && row.predicted_price !== undefined) price = parseFloat(row.predicted_price);
        if (date && !isNaN(price)) {
          results.push({ date, price });
        }
      })
      .on('end', resolve)
      .on('error', reject);
  });
  if (results.length === 0) {
    console.log('No valid predicted data found.');
    return;
  }
  const ref = db.ref(`predicted_stocks/${symbol}-${model}`);
  await ref.remove();
  // Batch upload: use set() with an object where each key is the date
  const batchData = {};
  for (const dataPoint of results) {
    batchData[dataPoint.date] = { price: dataPoint.price };
  }
  await ref.set(batchData);
  console.log(`✅ Uploaded ${results.length} predicted data points for ${symbol}-${model} to predicted_stocks in Firebase.`);
}


// CLI usage
const args = process.argv.slice(2);
if (args.length !== 2) {
  console.log('Usage: node modules/predicted-upload.js <SYMBOL> <MODEL>');
  process.exit(1);
}

uploadPredicted(args[0], args[1])
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Upload failed:', error);
    process.exit(1);
  });
