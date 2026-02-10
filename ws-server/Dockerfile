FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY ws-server/package*.json ./ws-server/
COPY shared/package*.json ./shared/

# Install dependencies
RUN npm install --workspace=ws-server --workspace=shared

# Copy source code
COPY shared/ ./shared/
COPY ws-server/ ./ws-server/

# Build
RUN npm run build --workspace=shared
RUN npm run build --workspace=ws-server

WORKDIR /app/ws-server

EXPOSE 8080

CMD ["npm", "start"]
