FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

FROM node:20-alpine

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci --omit=dev

COPY --from=builder /usr/src/app/src ./src
COPY --from=builder /usr/src/app/.sequelizerc ./

EXPOSE 5000

ENV NODE_ENV=production

CMD ["npm", "start"]
