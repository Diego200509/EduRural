# Hito 2 — Revisión del diseño y módulo de asistencia  

Sistema web para el seguimiento de estudiantes, control de asistencia y detección de riesgo de deserción en contextos rurales.

**Stack tecnológico:** Next.js (TypeScript, Tailwind, shadcn) · NestJS (TypeScript) · MongoDB  

---

## 1. Informe de avance del diseño inicial  

### 1.1 Estado actual del sistema  

En este segundo hito se ha avanzado significativamente en la consolidación del diseño del sistema y en la implementación funcional de los módulos principales definidos en la etapa inicial.

El sistema mantiene una arquitectura cliente-servidor, con una separación clara entre:

- **Frontend:** desarrollado con Next.js, encargado de la interfaz de usuario.
- **Backend:** desarrollado con NestJS, encargado de la lógica de negocio y exposición de la API.
- **Base de datos:** MongoDB, utilizada para la persistencia de la información.

La estructura del proyecto se encuentra organizada en carpetas independientes (`frontend/` y `backend/`), lo que permite una mejor escalabilidad, mantenibilidad y separación de responsabilidades.

---

### 1.2 Evolución del diseño  

A partir del diseño planteado en el hito 1, se han logrado avances importantes en la implementación real del sistema, validando las decisiones arquitectónicas iniciales.

Se ha establecido correctamente la comunicación entre frontend y backend, permitiendo que los datos ingresados desde la interfaz sean procesados, validados y almacenados en la base de datos.

Además, el sistema ha sido estructurado en módulos funcionales, lo que facilita su crecimiento progresivo y la incorporación de nuevas funcionalidades en futuras etapas.

---

## 2. Estado del módulo de registro de estudiantes  

El módulo de registro de estudiantes se encuentra completamente implementado y funcional.

### Funcionalidades desarrolladas:
- Registro de estudiantes mediante formulario en el frontend.
- Validación básica de datos en frontend y backend.
- Envío de información al backend a través de la API REST.
- Persistencia de los datos en MongoDB mediante Mongoose.
- Consulta y listado de estudiantes registrados.

### Flujo de funcionamiento:
1. El usuario ingresa los datos del estudiante en el formulario.
2. El frontend envía la información al backend.
3. El backend valida y almacena los datos en MongoDB.
4. Los estudiantes pueden ser consultados posteriormente desde la interfaz.

Este módulo constituye la base principal del sistema y permite la gestión inicial de la información académica.

---

## 3. Implementación del control de asistencia  

Aunque en esta etapa se requería únicamente la configuración básica del módulo de asistencia, se ha logrado avanzar más allá de lo planificado mediante la implementación inicial funcional del mismo.

### Avances realizados:
- Creación del módulo **attendance** en el backend.
- Definición del modelo de datos para la asistencia.
- Implementación de endpoints básicos para registrar y consultar asistencia.
- Desarrollo inicial de la interfaz en el frontend para registrar asistencia.

### Modelo de datos:
- `studentId`: referencia al estudiante
- `date`: fecha de la asistencia
- `status`: estado (presente / ausente)

### Estado actual:
El módulo de asistencia cuenta con una implementación funcional básica que permite registrar información y validar la integración entre frontend, backend y base de datos.

Este avance permite comprobar el funcionamiento completo del sistema y facilita el desarrollo de mejoras en etapas posteriores.

---

## 4. Demo del sistema  

En esta etapa se dispone de una demostración funcional del sistema que permite:

- Registrar estudiantes desde el frontend.
- Visualizar la comunicación entre cliente y servidor.
- Validar la persistencia de datos en MongoDB.
- Realizar registros básicos de asistencia.

La demo evidencia que el sistema ya cuenta con una base funcional operativa, sobre la cual se pueden construir nuevas funcionalidades.

---

## 5. Dificultades encontradas  

Durante el desarrollo del hito 2 se identificaron los siguientes desafíos:

- Integración entre frontend y backend, especialmente en la definición de estructuras de datos consistentes.
- Configuración inicial de MongoDB y manejo de esquemas con Mongoose.
- Diseño de un modelo de asistencia que sea simple pero escalable.
- Mejora de la interfaz de usuario, ya que inicialmente presentaba un diseño básico y poco visual.
- Gestión del tiempo para avanzar en múltiples módulos de forma simultánea.

---

## 6. Próximos pasos  

Para continuar con el desarrollo del sistema se plantean las siguientes actividades:

- Mejorar la interfaz de usuario, incorporando un diseño más visual, moderno y atractivo.
- Optimizar validaciones en frontend y backend.
- Implementar visualización de asistencia por estudiante.
- Desarrollar el módulo de alertas de riesgo de deserción.
- Refinar la experiencia de usuario para facilitar su uso en contextos rurales.

---

## 7. Conclusión  

El sistema ha evolucionado desde una propuesta conceptual hacia una implementación funcional, validando su arquitectura y permitiendo la gestión real de estudiantes y asistencia.

Se han logrado avances importantes incluso más allá de lo inicialmente requerido, lo que demuestra la viabilidad del proyecto y establece una base sólida para el desarrollo de funcionalidades más avanzadas en las siguientes etapas.