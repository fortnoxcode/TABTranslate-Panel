FROM node:22-alpine

WORKDIR /app

ARG ORIGIN
ENV ORIGIN=$ORIGIN

COPY package.json yarn.lock ./
RUN yarn install --non-interactive

COPY . .
RUN yarn build

ENV NODE_ENV=production

EXPOSE 5173

CMD ["node", "build"]
