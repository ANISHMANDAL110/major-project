// CLI for uploading a single company CSV file to Firebase (date and close price only)
const fs = require('fs');
const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://stock-chart-app-42d80-default-rtdb.firebaseio.com"
});
const db = admin.database();

async function uploadSingleCSV(filePath, symbol) {
  const results = [];
  await new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(require('csv-parser')())
      .on('data', (data) => {
        const publishedDate = data.published_date;
        const closePrice = data.close;
        if (publishedDate && closePrice && !isNaN(parseFloat(closePrice))) {
          results.push({ date: publishedDate, price: parseFloat(closePrice) });
        }
      })
      .on('end', resolve)
      .on('error', reject);
  });
  if (results.length === 0) {
    console.log('No valid data found.');
    return;
  }
  const stockRef = db.ref(`stocks/${symbol}`);
  await stockRef.remove();
  // Batch upload: use set() with an object where each key is the date
  const batchData = {};
  for (const dataPoint of results) {
    batchData[dataPoint.date] = { price: dataPoint.price };
  }
  await stockRef.set(batchData);
  console.log(`✅ Uploaded ${results.length} records for ${symbol} (date & close price only, batch upload).`);
}

// CLI usage
const args = process.argv.slice(2);
if (args.length !== 2) {
  console.log('Usage: node modules/upload-stock.js <file_path> <symbol>');
  process.exit(1);
}

uploadSingleCSV(args[0], args[1])
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Upload failed:', error);
    process.exit(1);
  });
