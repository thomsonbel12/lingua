FROM node:22-slim
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build
ENV NODE_ENV=production
EXPOSE 3000
# Migrate + seed (ngôn ngữ, tài khoản admin) rồi chạy ứng dụng.
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && npm start"]
