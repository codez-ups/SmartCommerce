FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY backend/package*.json ./

# Install dependencies
RUN npm install --production

# Copy app source
COPY backend/ ./
COPY frontend/ ./frontend/

# Create non-root user
RUN adduser -S nodejs && chown -R nodejs /app
USER nodejs

EXPOSE 3000

CMD ["node", "app.js"]