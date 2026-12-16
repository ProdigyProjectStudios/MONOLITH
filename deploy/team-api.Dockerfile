FROM node:24-bookworm-slim AS qa
WORKDIR /qa
COPY package.json package-lock.json ./
RUN npm ci --workspaces=false --include=dev --ignore-scripts --no-audit --no-fund
COPY scripts/qa-agency.mjs ./

# Inherit the existing API image via the Compose worker build context.
FROM monolith_base
USER root
RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources \
 && apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation \
 && rm -rf /var/lib/apt/lists/*
COPY --from=qa /usr/local/bin/node /usr/local/bin/node
COPY --from=qa /qa /opt/qa
ENV MONOLITH_QA_RUNNER=/opt/qa/qa-agency.mjs
USER 1000:1000
