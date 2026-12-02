# Hito 5 · Capas con repositorio

**Grupo:** ______

## 1. Capas de su recurso

| Capa (2.3.1) | Archivo | Qué hace | Qué NO hace |
|---|---|---|---|
| Presentación | `routes/____` + `controllers/____` | | |
| Negocio | `services/____` | | |
| Persistencia | `repositories/____` | | |
| Datos | `models/____` + MongoDB | | |

## 2. Funciones del repositorio

| Función | Llamada a Mongoose | La usa el servicio en… |
|---|---|---|
| | | |
| | | |

## 3. Una ventaja de las capas (2.3.2), con su código

Elija una y explíquela con un ejemplo de **su** proyecto:
- Mantenimiento: si la colección pasara a otra base, ¿qué archivos cambian y cuáles no?
- Pruebas: ¿qué capa se puede probar sin levantar MongoDB?
- Escalabilidad: ¿dónde agregaría una caché sin tocar el controlador?
