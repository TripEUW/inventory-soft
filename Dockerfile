FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

# Dependencias de la aplicación
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Código del servidor y agente
COPY server ./server
COPY agent ./agent
COPY db ./db

# Interfaz Vue: se compila dentro de la imagen
COPY front ./front
COPY vite.config.mjs ./
RUN npm install --no-audit --no-fund vite @vitejs/plugin-vue && npm run build && rm -rf node_modules/vite node_modules/@vitejs

RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 3300 443
CMD ["node", "server/index.js"]
