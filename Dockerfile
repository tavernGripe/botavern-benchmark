FROM node:24-alpine AS base
WORKDIR /app
COPY server.mjs ./
USER node
EXPOSE 9009
ENTRYPOINT ["node","server.mjs"]
FROM base AS baseline
COPY solver.mjs ./
CMD ["--baseline"]
FROM base AS judge
COPY engine.ts ./
