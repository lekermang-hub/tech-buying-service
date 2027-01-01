FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY web ./web
ENV MARKET_HOST=0.0.0.0
EXPOSE 8080
CMD ["node", "src/listen.mjs"]
