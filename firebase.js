const admin = require('firebase-admin');
const serviceAccount = require('./key.json'); // Ruta al archivo de clave de servicio
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();
module.exports = db; // Exporta la conexión a Firestore para usarla en otros archivos