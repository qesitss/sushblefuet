FROM node:20-alpine
WORKDIR /deps
RUN npm init -y && npm install --omit=dev express@4.19.2 socket.io@4.7.5 telegraf@4.16.3
ENV NODE_PATH=/deps/node_modules
WORKDIR /app
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
