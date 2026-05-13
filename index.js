const express = require('express');
const app = express();
const port = 3000;

const db = require('./firebase'); // Conexión a Firebase

app.use(express.json()); // Permite leer JSON

//  COLECCIONES FIREBASE
const productosCollection = db.collection('Productos');
const clientesCollection = db.collection('Clientes');
const ventasCollection = db.collection('Ventas');
const ventasProductosCollection = db.collection('VentasProductos');


//  INICIO DEL SERVIDOR
app.listen(port, () => {
    console.log(`Servidor escuchando en http://localhost:${port}`);
});


//  RUTA PRINCIPAL
app.get('/', (req, res) => {
    res.send('Servidor Node.js funcionando!');
});



//PRODUCTOS 

// LEER PRODUCTOS
app.get('/productos', async (req, res) => {

    try {

        const snapshot = await productosCollection.get();

        const productos = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json(productos);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al obtener productos"
        });
    }
});


// CREAR PRODUCTO
app.post('/productos', async (req, res) => {

    try {

        const docRef = await productosCollection.add({
            ...req.body,
            fecha: new Date()
        });

        res.json({
            message: "Producto agregado exitosamente",
            id: docRef.id
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al agregar producto"
        });
    }
});


// ACTUALIZAR PRODUCTO
app.put('/productos/:id', async (req, res) => {

    try {

        await productosCollection
            .doc(req.params.id)
            .update(req.body);

        res.json({
            message: "Producto actualizado"
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al actualizar producto"
        });
    }
});


// ELIMINAR PRODUCTO
app.delete('/productos/:id', async (req, res) => {

    try {

        await productosCollection
            .doc(req.params.id)
            .delete();

        res.json({
            message: "Producto eliminado"
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al eliminar producto"
        });
    }
});

//CLIENTES 
// LEER CLIENTES
app.get('/clientes', async (req, res) => {

    try {

        const snapshot = await clientesCollection.get();

        const clientes = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json(clientes);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al obtener clientes"
        });
    }
});

// CREAR CLIENTE
app.post('/clientes', async (req, res) => {

    try {

        const docRef = await clientesCollection.add({
            ...req.body,
            fecha: new Date()
        });

        res.json({
            message: "Cliente agregado exitosamente",
            id: docRef.id
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al agregar cliente"
        });
    }
});

//VENTAS
// LEER VENTAS
app.get('/ventas', async (req, res) => {

    try {

        const snapshot = await ventasCollection.get();

        const ventas = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json(ventas);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al obtener ventas"
        });
    }
});


// CREAR VENTA
app.post('/ventas', async (req, res) => {

    try {

        const {
            cliente,
            total,
            productos
        } = req.body;

        // CREAR VENTA
        const ventaRef = await ventasCollection.add({
            cliente,
            total,
            fecha: new Date()
        });

        // CREAR RELACIONES
        for (const producto of productos) {

            const productoDoc = await productosCollection
                .doc(producto.IDproducto)
                .get();

            if (!productoDoc.exists) {

                return res.status(404).json({
                    message: `Producto ${producto.IDproducto} no encontrado`
                });
            }

            await ventasProductosCollection.add({
                IDventa: ventaRef.id,
                IDproducto: producto.IDproducto,
                cantidad: producto.cantidad
            });
        }

        res.json({
            message: "Venta agregada exitosamente",
            id: ventaRef.id
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al agregar venta"
        });
    }
});

//VENTAS PRODUCTOS 
// VER TODAS LAS RELACIONES
app.get('/ventasproductos', async (req, res) => {

    try {

        const snapshot = await ventasProductosCollection.get();

        const relaciones = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        res.json(relaciones);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al obtener relaciones"
        });
    }
});


// VER PRODUCTOS DE UNA VENTA
app.get('/ventas/:id/productos', async (req, res) => {

    try {

        const ventaId = req.params.id;

        const ventaDoc = await ventasCollection
            .doc(ventaId)
            .get();

        if (!ventaDoc.exists) {

            return res.status(404).json({
                message: "Venta no encontrada"
            });
        }

        const snapshot = await ventasProductosCollection
            .where('IDventa', '==', ventaId)
            .get();

        const productos = await Promise.all(

            snapshot.docs.map(async (doc) => {

                const relacion = doc.data();

                const productoDoc = await productosCollection
                    .doc(relacion.IDproducto)
                    .get();

                if (!productoDoc.exists) return null;

                return {
                    id: productoDoc.id,
                    ...productoDoc.data(),
                    cantidad: relacion.cantidad
                };
            })
        );

        res.json({
            venta: {
                id: ventaDoc.id,
                ...ventaDoc.data()
            },
            productos: productos.filter(p => p !== null)
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al obtener productos de la venta"
        });
    }
});


// VER VENTAS DE UN PRODUCTO
app.get('/productos/:id/ventas', async (req, res) => {

    try {

        const productoId = req.params.id;

        const productoDoc = await productosCollection
            .doc(productoId)
            .get();

        if (!productoDoc.exists) {

            return res.status(404).json({
                message: "Producto no encontrado"
            });
        }

        const snapshot = await ventasProductosCollection
            .where('IDproducto', '==', productoId)
            .get();

        const ventas = await Promise.all(

            snapshot.docs.map(async (doc) => {

                const relacion = doc.data();

                const ventaDoc = await ventasCollection
                    .doc(relacion.IDventa)
                    .get();

                if (!ventaDoc.exists) return null;

                return {
                    id: ventaDoc.id,
                    ...ventaDoc.data(),
                    cantidad: relacion.cantidad
                };
            })
        );

        res.json({
            producto: {
                id: productoDoc.id,
                ...productoDoc.data()
            },
            ventas: ventas.filter(v => v !== null)
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Error al obtener ventas del producto"
        });
    }
});