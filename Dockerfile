FROM node:24-alpine
WORKDIR /app
RUN npm install --global pnpm@11.25.0 --ignore-scripts
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod --ignore-scripts
COPY arcade-logo.png arcade-logo.svg favicon.svg favicon.png favicon.ico robots.txt sitemap.xml manifest.webmanifest cloud-achievements.js cloud-achievements-store.cjs account-mail.cjs Dockerfile .dockerignore verify-package.cjs server.cjs social-server.cjs google-auth.cjs oauth-providers.cjs oauth-flows.cjs service-monitor.cjs social-store.cjs rankings-rules.js rankings-store.cjs achievement-requirements.json arcade-unlocks.js arcade.js snake.js bonus-games.js minigolf.js neon-salvage-challenges.js neon-salvage-model.js index.html ./
COPY royal-cards ./royal-cards
COPY web-assets ./web-assets
COPY spiele ./spiele
RUN node verify-package.cjs
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node", "server.cjs"]
