🏰 DM Master: Crónicas Antiguas (Proyecto IA - DAW)

DM Master es una aplicación web Full-Stack diseñada para gestionar y jugar campañas de Dungeons & Dragons (D&D) asistidas por Inteligencia Artificial.

El objetivo principal es comparar en tiempo real la capacidad narrativa de dos modelos de IA (Llama 3.1 8B vs Llama 3.3 70B) actuando como Dungeon Masters, integrando herramientas de juego reales como gestión de personajes, tiradas de dados y persistencia de datos.

🚀 Características Principales

Comparativa de IAs: Juega la misma aventura simultáneamente con un modelo optimizado para velocidad y otro para creatividad.

Gestión de Usuarios: Sistema completo de Registro y Login. Cada usuario tiene sus partidas privadas.

Creador de Personajes: Interfaz para crear y guardar fichas de héroes (Nombre, Raza, Clase).

Herramientas D&D: Tirador de dados integrado (d4, d6, d8, d10, d12, d20) con animaciones y cálculo automático en el chat.

Persistencia de Datos: Base de datos local (JSON) que guarda usuarios, historial de chat y estado de la partida automáticamente.

Interfaz Inmersiva: Diseño visual estilo "Pergamino Antiguo" utilizando Tailwind CSS.

🛠️ Tecnologías Utilizadas

Backend: Node.js, Express.

Frontend: HTML5, JavaScript (Vanilla), Tailwind CSS (CDN).

Inteligencia Artificial: Groq SDK (Modelos Meta Llama).

Iconos: Lucide Icons.

Base de Datos: Sistema de archivos local (fs con JSON).

📦 Instrucciones de Instalación y Despliegue

Sigue estos pasos para ejecutar el proyecto en tu máquina local:

1. Requisitos Previos

Tener instalado Node.js (v18 o superior).

Tener Git instalado.

2. Clonar el Repositorio

Descarga el código fuente en tu ordenador:

git clone <https://github.com/pescfer10/dm-master-daw.git>
cd mi-proyecto-dm


3. Instalar Dependencias

Ejecuta el siguiente comando para descargar las librerías necesarias (express, groq-sdk, dotenv, etc.):

npm install


4. Configuración del Entorno (.env)

El proyecto necesita una clave de API para conectar con la Inteligencia Artificial.

Copia el archivo .env en la raíz del proyecto que te he pasado por classroom


Nota: El archivo .env está incluido en .gitignore por seguridad para no subir claves privadas al repositorio.

5. Arrancar el Proyecto

Inicia el servidor backend con el siguiente comando:

node server.js


Verás un mensaje en la consola indicando: Servidor D&D corriendo en 3000.

6. Acceder a la Aplicación

Abre tu navegador web favorito y visita la dirección:
http://localhost:3000

🧪 Análisis de la Comparativa (Informe Breve)

Durante el desarrollo se han observado las siguientes diferencias entre los modelos:

Llama 3.1 8B (Columna Izquierda):

Velocidad: Respuesta casi instantánea.

Estilo: Directo y conciso. Ideal para combates rápidos.

Llama 3.3 70B (Columna Derecha):

Velocidad: Ligeramente más lento (segundos).

Estilo: Mucho más descriptivo y literario. Mantiene mejor la coherencia a largo plazo y la atmósfera de rol.

📋 Autor

Proyecto realizado para la asignatura de Inteligencia Artificial (2º DAW) por Pedro Escudero.