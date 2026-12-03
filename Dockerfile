FROM node:20-alpine

WORKDIR /app

# Copia apenas os arquivos de dependência primeiro (cache melhor)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copia o resto do código
COPY . .

# Porta padrão (Railway/Render/Heroku sobrescrevem com a variável PORT)
ENV PORT=3000
ENV HOST=0.0.0.0
ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "server.js"]
