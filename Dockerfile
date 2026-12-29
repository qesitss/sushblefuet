FROM node:20-alpine

# зависимости ставим ВНЕ /app — этот каталог Bothost перекрывает mount'ом из Git
WORKDIR /deps
COPY package*.json ./
RUN npm install --omit=dev
ENV NODE_PATH=/deps/node_modules

WORKDIR /app
COPY . .

EXPOSE 3000
CMD ["node", "server.js"]