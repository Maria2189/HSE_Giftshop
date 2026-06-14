FROM node:20-alpine

WORKDIR /app

# Сначала копируем только package*.json — это слой кэшируется,
# и npm install не запускается каждый раз при изменении кода
COPY package*.json ./
RUN npm install

# Теперь копируем весь исходный код
COPY . .

EXPOSE 5173

# host: позволяет docker слушать снаружи контейнера
# Vite сам следит за изменениями файлов и перезагружает страницу
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
