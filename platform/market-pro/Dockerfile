FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY web ./web
ENV MARKET_HOST=0.0.0.0
ENV MARKET_PORT=8791
EXPOSE 8791
CMD ["node", "src/listen.mjs"]
