# Hito 6 · API con PostgreSQL y MongoDB juntos

**Grupo:** ______

## 1. Qué va a cada base

| Dato | Base | Por qué |
|---|---|---|
| | PostgreSQL | |
| | MongoDB | |

Referencia entre bases: el documento de MongoDB guarda `____Id` (id de PostgreSQL). El usuario sale de `req.user.id`.

## 2. Endpoints que usan las dos bases

| Endpoint | Lee de PostgreSQL | Lee/escribe en MongoDB | Consultas en total (con 50 documentos) |
|---|---|---|---|
| `POST /api/<recurso>` | ¿existe el ____? (404) | crea | |
| `GET /api/<padre>/:id/<recurso>` | el ____ | `aggregate` + lista | |
| `GET /api/<recurso>` | ____ con `in` | lista | |

## 3. Borrado entre bases

Al borrar un `____` de PostgreSQL, sus documentos de MongoDB: se borran después / se rechaza con 409.

Orden de las operaciones:
1.
2.

## 4. Sin transacción

¿Qué pasa si la segunda escritura falla? ¿Cómo lo detectaría y lo corregiría?
