// Datos de prueba U2 · Parte 2: reseñas en MongoDB para la lista, los filtros y el explain.
// Uso: npm run db:seed (PostgreSQL) y después npm run seed:u2
// Lee de PostgreSQL los productos y el usuario de prueba reales, porque sus UUID
// cambian cada vez que se corre prisma/seed.js.
require("dotenv").config();
const mongoose = require("mongoose");
const prisma = require("../src/db/prisma");
const Resena = require("../src/models/resena");

const EMAIL_PRUEBA = "admin@apdaf.com"; // usuario ADMIN de prisma/seed.js (ver docs/u2/acuerdos.md)
const TOTAL = 45;
const ESTADOS = ["pendiente", "publicada", "oculta"];
const COMENTARIOS = [
  "La tela es cómoda y la talla coincide con la guía.",
  "Buen acabado, pero el color se desgastó tras varios lavados.",
  "Llegó a tiempo y el bordado del logo está muy bien hecho.",
  "La talla vino un poco grande, recomiendo pedir una menos.",
  "Material resistente, mi hijo la usa todos los días sin problema.",
  "El precio es justo para la calidad que ofrece la prenda.",
  "Las costuras se soltaron al mes de uso, esperaba más.",
  "Excelente atención al cambiar la talla en la tienda.",
];

async function main() {
  await mongoose.connect(process.env.MONGODB_URI); // la MISMA URL del .env que usa la API

  const productos = await prisma.product.findMany({ select: { uuid: true, name: true }, orderBy: { id: "asc" } });
  const usuario = await prisma.user.findUnique({ where: { email: EMAIL_PRUEBA }, select: { uuid: true } });
  if (productos.length < 3) throw new Error("Se necesitan al menos 3 productos en PostgreSQL: corre npm run db:seed");
  if (!usuario) throw new Error(`No existe ${EMAIL_PRUEBA} en PostgreSQL: corre npm run db:seed`);

  // 1. Limpia la colección para poder correr el script varias veces
  await Resena.deleteMany({});

  // 2. Reseñas repartidas entre los productos, con estado, calificación y fecha variados
  const ahora = Date.now();
  const docs = Array.from({ length: TOTAL }, (_, i) => {
    const fecha = new Date(ahora - i * 6 * 60 * 60 * 1000); // una cada 6 horas hacia atrás
    return {
      productoId: productos[i % productos.length].uuid,
      usuarioId: usuario.uuid,
      calificacion: ((i * 7) % 5) + 1, // 1..5 sin orden
      comentario: COMENTARIOS[i % COMENTARIOS.length],
      estado: ESTADOS[i % ESTADOS.length],
      fechaCreacion: fecha,
      createdAt: fecha,
      updatedAt: fecha,
    };
  });
  // timestamps: false → respeta las fechas variadas (así el orden por createdAt se nota)
  await Resena.insertMany(docs, { timestamps: false });

  // 3. Resumen
  for (const p of productos) {
    console.log(`${p.uuid}  ${p.name}: ${await Resena.countDocuments({ productoId: p.uuid })} reseñas`);
  }
  console.log(`Seed U2 listo: ${await Resena.countDocuments()} reseñas en la colección resenas`);
}

main()
  .catch((error) => {
    console.error("Seed U2 falló:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await mongoose.disconnect();
  });
