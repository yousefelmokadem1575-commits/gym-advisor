# ---- build frontend ----
FROM node:20-slim AS fe
WORKDIR /repo/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- runtime ----
FROM python:3.12-slim
WORKDIR /repo/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=fe /repo/frontend/dist /repo/frontend/dist
ENV PORT=7860
ENV JWT_SECRET=58005b0dd605d92481db2e02a7720669699fe46f57eb08c30131db7e33fba049
EXPOSE 7860
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
