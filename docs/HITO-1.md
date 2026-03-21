# Hito 1 — Revisión 21 de marzo  

Sistema web para el seguimiento de estudiantes, control de asistencia y detección de riesgo de deserción en contextos rurales.

**Stack tecnológico:** Next.js (TypeScript, Tailwind, shadcn) · NestJS (TypeScript) · MongoDB  

---

## 1. Informe de avance  

### 1.1 Descripción del problema  

En las zonas rurales, la deserción escolar es una problemática compleja que no depende únicamente del rendimiento académico. Factores como la necesidad de trabajar, las largas distancias hacia los centros educativos, la conectividad limitada y la falta de seguimiento institucional influyen directamente en la permanencia de los estudiantes.

En muchos casos, la ausencia de herramientas que permitan registrar información de manera organizada y detectar señales tempranas de riesgo provoca que las intervenciones se realicen de forma tardía o insuficiente.

En este contexto, el presente proyecto busca aportar una solución tecnológica que facilite el seguimiento académico mediante el registro de estudiantes, el control de asistencia y, en etapas posteriores, la identificación de riesgo de deserción.

---

### 1.2 Objetivo del sistema  

El objetivo del sistema es desarrollar una aplicación web que permita a las instituciones educativas rurales gestionar y monitorear la información de sus estudiantes de manera sencilla y accesible.

En esta primera etapa, el sistema permite registrar estudiantes y se encuentra en proceso de implementación del control de asistencia. Posteriormente, se incorporarán funcionalidades orientadas a la detección de riesgo de deserción y generación de alertas, considerando las limitaciones del entorno rural.

---

### 1.3 Estado actual del diseño  

Hasta la fecha correspondiente al primer hito, se ha definido la arquitectura general del sistema, basada en una separación entre frontend, backend y base de datos.

El proyecto está organizado en dos componentes principales:
- Un cliente web desarrollado con Next.js, enfocado en una interfaz clara y fácil de usar.
- Un backend desarrollado con NestJS, encargado de la lógica del sistema y la exposición de una API REST.

Para la persistencia de datos se ha seleccionado MongoDB, y ya se han instalado las dependencias necesarias para su integración en el backend.

A nivel estructural, el sistema está dividido en módulos principales:
- Estudiantes
- Asistencia
- Alertas (planificado)

---

### 1.4 Funcionalidades implementadas  

En esta etapa inicial ya se cuenta con avances funcionales en el sistema:

**Registro de estudiantes:**  
Se ha implementado un formulario que permite registrar información básica de los estudiantes, como nombre, edad, curso y otros datos relevantes. Esta funcionalidad constituye el núcleo inicial del sistema.

**Control de asistencia (configuración inicial):**  
Se ha definido la estructura para registrar la asistencia de los estudiantes por fecha. Actualmente se encuentra en fase de implementación y pruebas, considerando su integración con el módulo de estudiantes.

---

### 1.5 Demo del sistema  

Se dispone de una demostración básica del sistema que permite visualizar el funcionamiento del registro de estudiantes. A través de esta demo, se puede evidenciar la interacción entre la interfaz y la estructura del sistema.

El módulo de asistencia aún se encuentra en desarrollo, pero su diseño y flujo de funcionamiento ya están definidos.

---

### 1.6 Dificultades encontradas  

Durante el desarrollo de este primer hito se han identificado algunas dificultades:

- Definir un modelo de datos adecuado para representar el contexto rural sin añadir complejidad innecesaria.
- Considerar las limitaciones de conectividad en el diseño del sistema.
- Configurar correctamente la integración entre NestJS y MongoDB.
- Coordinar el desarrollo entre frontend y backend para mantener consistencia en la estructura de datos.

---

### 1.7 Próximos pasos  

Para continuar con el desarrollo del proyecto se plantean las siguientes actividades:

- Finalizar la integración con MongoDB.
- Implementar completamente el módulo de control de asistencia.
- Conectar el frontend con el backend mediante la API.
- Desarrollar funcionalidades básicas de consulta de datos.
- Avanzar hacia el módulo de alertas de riesgo de deserción.

---

## 2. Diseño inicial del sistema  

### 2.1 Módulos principales  

El sistema se organiza en los siguientes módulos:

- **Students:** gestión de estudiantes (registro, consulta y actualización).
- **Attendance:** registro y control de asistencia.
- **Alerts:** módulo planificado para detectar riesgo de deserción.

---

### 2.2 Estructura del sistema  

El sistema sigue una arquitectura cliente-servidor:

- El frontend, desarrollado con Next.js, gestiona la interfaz de usuario.
- El backend, desarrollado con NestJS, procesa la lógica y expone los servicios.
- La base de datos MongoDB almacena la información del sistema.

---

### 2.3 Flujo básico de uso  

1. El usuario accede al sistema.
2. Registra estudiantes mediante un formulario.
3. Consulta la información registrada.
4. Registra la asistencia de los estudiantes.
5. El sistema almacena los datos para análisis posterior.

---

## 3. Estado de implementación solicitado (revisión del cliente)

De acuerdo con los criterios definidos para la revisión del 21 de marzo, el estado del sistema es el siguiente:

- **Diseño inicial:** definido, incluyendo estructura del sistema y módulos principales.
- **Registro de estudiantes:** implementado y funcional.
- **Control de asistencia:** en proceso de implementación y pruebas.
- **Demo:** disponible para el registro de estudiantes.
- **Dificultades:** identificadas y documentadas en este informe.

---

## 4. Ajustes y mejoras identificadas  

Se han identificado posibles mejoras para futuras iteraciones:

- Implementar autenticación y gestión de usuarios.
- Incorporar información de instituciones o ubicaciones.
- Generar reportes para facilitar la toma de decisiones.
- Definir reglas claras para detectar riesgo de deserción.
- Mejorar la usabilidad en dispositivos móviles.
- Evaluar funcionalidades offline para entornos rurales.

---
