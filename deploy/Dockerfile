# The web server and the built game, as one image. Build from the repository's root:
#   docker build -f deploy/Dockerfile --build-arg COMMIT=$(git rev-parse HEAD) -t fk/web .
# Files reach it only if deploy/Dockerfile.dockerignore lets them through.

FROM node:26.13.1-trixie-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS base
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./

FROM base AS build
RUN npm ci
COPY web/ ./
RUN npm run build

FROM base
RUN npm ci --omit=dev
COPY web/server/ ./server/
COPY --from=build /app/web/public/ ./public/

# Not node's own user, 1000, because that number is often a person's login on the server. The password files belong to this group.
USER 10001:10001
# A container's own loopback can't be reached from outside it. Compose decides where the port is published.
ENV NODE_ENV=production HOST=0.0.0.0
EXPOSE 8090
CMD ["node", "server/main.js"]

# Last, so a new commit reuses every layer above.
ARG COMMIT=unknown
ENV COMMIT=$COMMIT
LABEL org.opencontainers.image.revision=$COMMIT
