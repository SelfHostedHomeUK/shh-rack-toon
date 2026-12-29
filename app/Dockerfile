FROM node:24-alpine
RUN apk add --no-cache nmap nmap-scripts
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
CMD ["node", "server.js"]
