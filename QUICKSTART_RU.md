# 🚀 Быстрый старт - QazVerify

## Что нужно для запуска

### Вариант 1: Локальный запуск (для разработки)

#### Требования:
- **Node.js 20+** - [скачать](https://nodejs.org/)
- **AWS аккаунт** с настроенными credentials
- **AWS CLI** - [установка](https://aws.amazon.com/cli/)

#### Шаг 1: Установка зависимостей

```bash
cd QazVerify

# Установить все зависимости
npm install

# Собрать shared библиотеку
npm run build --workspace=shared
```

#### Шаг 2: Настройка AWS credentials

```bash
# Настроить AWS CLI
aws configure

# Вам нужно будет ввести:
# AWS Access Key ID: [ваш ключ]
# AWS Secret Access Key: [ваш секретный ключ]
# Default region name: us-east-1 (или другой регион)
# Default output format: json
```

**Где взять AWS ключи:**
1. Войдите в AWS Console
2. Перейдите в IAM → Users → [ваш пользователь] → Security credentials
3. Нажмите "Create access key"
4. Сохраните Access Key ID и Secret Access Key

#### Шаг 3: Включить AWS Bedrock модели

**ВАЖНО!** Без этого анализ не будет работать:

1. Откройте AWS Console
2. Перейдите в **Amazon Bedrock** → **Model access**
3. Нажмите **"Manage model access"**
4. Включите (Request access):
   - ✅ **Claude 3.5 Sonnet v2**
   - ✅ **Claude 3 Haiku**
5. Дождитесь одобрения (обычно моментально)

#### Шаг 4: Локальный запуск Frontend (без бэкенда)

```bash
cd frontend

# Создать файл .env.local
cat > .env.local << 'EOF'
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_WS_URL=ws://localhost:8080
EOF

# Запустить
npm install
npm run dev
```

Откройте http://localhost:3000

**Примечание:** Без развернутого бэкенда кнопки анализа не будут работать, но вы увидите UI.

---

## Вариант 2: Полный деплой в AWS (продакшн)

### Шаг 1: Подготовка

```bash
cd QazVerify

# Установить зависимости
npm install

# Собрать все workspace
npm run build --workspace=shared
npm run build --workspace=backend
```

### Шаг 2: Установить AWS CDK

```bash
# Установить CDK глобально
npm install -g aws-cdk

# Проверить версию
cdk --version
```

### Шаг 3: Развернуть AWS инфраструктуру

```bash
cd infra

# Установить зависимости
npm install

# Инициализация CDK (только первый раз)
cdk bootstrap

# Посмотреть что будет создано
cdk synth

# Развернуть все ресурсы
cdk deploy --all --require-approval never
```

**Это создаст:**
- S3 бакеты
- DynamoDB таблицы
- Lambda функции
- API Gateway
- ECS кластер для WebSocket сервера
- Load Balancer

**Время деплоя:** ~15-20 минут

#### После деплоя вы получите:

```
Outputs:
QazVerifyStack.ApiEndpoint = https://xxxxx.execute-api.us-east-1.amazonaws.com/prod/
QazVerifyStack.WebSocketEndpoint = ws://qazverify-xxxxx.us-east-1.elb.amazonaws.com
QazVerifyStack.UploadBucketName = qazverify-uploads-123456789
```

**Сохраните эти URL - они понадобятся для фронтенда!**

### Шаг 4: Развернуть Frontend на Vercel

```bash
cd ../frontend

# Создать .env.local с реальными URL из предыдущего шага
cat > .env.local << 'EOF'
NEXT_PUBLIC_API_URL=https://xxxxx.execute-api.us-east-1.amazonaws.com/prod
NEXT_PUBLIC_WS_URL=ws://qazverify-xxxxx.us-east-1.elb.amazonaws.com
EOF

# Установить Vercel CLI
npm install -g vercel

# Войти в Vercel
vercel login

# Развернуть
vercel --prod
```

**При деплое:**
1. Vercel спросит про настройки - нажимайте Enter (defaults)
2. После деплоя добавьте environment variables в Vercel Dashboard:
   - Зайдите на vercel.com → ваш проект → Settings → Environment Variables
   - Добавьте `NEXT_PUBLIC_API_URL` и `NEXT_PUBLIC_WS_URL`
   - Redeploy проект

### Шаг 5: Тестирование

```bash
# Протестируйте API
export API_URL="https://xxxxx.execute-api.us-east-1.amazonaws.com/prod"

curl -X POST ${API_URL}/analyze/text \
  -H "Content-Type: application/json" \
  -d '{"text": "Служба безопасности банка. Назовите код из СМС."}'

# Должен вернуть JSON с high risk score
```

---

## 🔑 Нужные API ключи и настройки

### Обязательно:

1. **AWS Access Keys** ✅
   - Где: AWS Console → IAM → Users → Security credentials
   - Нужно для: доступа к AWS сервисам
   - Настройка: `aws configure`

2. **AWS Bedrock доступ** ✅
   - Где: AWS Console → Bedrock → Model access
   - Нужно для: AI анализ текста
   - Настройка: включить Claude 3.5 Sonnet и Haiku

### НЕ нужно:

- ❌ OpenAI API ключ - **не нужен** (используем AWS Bedrock)
- ❌ Google Cloud API - **не нужен**
- ❌ Платные сторонние сервисы - **не нужны**

**Всё работает на AWS credits!**

---

## 📊 Стоимость

С $5000 AWS кредитов:
- ~500,000+ анализов
- ~$8-10 за 1000 анализов
- Достаточно для демо и конкурса

---

## ⚡ Быстрый тест без деплоя

Хотите просто посмотреть как работает детектор без AWS?

```bash
cd shared

# Создать тестовый файл
cat > test.js << 'EOF'
const { calculateRiskScore, detectLanguage } = require('./patterns/detector');

const text = "Служба безопасности банка Kaspi. Назовите код из СМС для отмены операции.";

const result = calculateRiskScore(text);

console.log('Risk Score:', result.score);
console.log('Red Flags:', result.redFlags.map(f => f.type));
console.log('Evidence:', result.redFlags[0]?.evidence);
EOF

# Запустить
node test.js
```

Это покажет как работает rule-based детектор локально.

---

## 🐛 Частые проблемы

### Проблема: "Command 'cdk' not found"

**Решение:**
```bash
npm install -g aws-cdk
```

### Проблема: "Access Denied" при деплое

**Решение:**
Проверьте AWS credentials:
```bash
aws sts get-caller-identity
```

Убедитесь что у пользователя есть права Administrator или CDK deploy permissions.

### Проблема: "Model access denied" в Bedrock

**Решение:**
1. AWS Console → Bedrock → Model access
2. Request access для Claude models
3. Подождите одобрения (обычно моментально)

### Проблема: Lambda timeout

**Решение:**
В `infra/lib/qazverify-stack.ts` увеличьте timeout:
```typescript
timeout: cdk.Duration.seconds(120)
```

---

## 📁 Структура проекта

```
QazVerify/
├── shared/              # Общие типы и паттерны детекции
├── backend/            # Lambda функции для AWS
├── ws-server/          # WebSocket сервер (Live Mode)
├── frontend/           # Next.js UI
├── infra/              # AWS CDK инфраструктура
└── test-cases/         # Тестовые примеры мошенничества
```

---

## 🎯 Следующие шаги

После успешного деплоя:

1. **Откройте фронтенд** - URL от Vercel
2. **Попробуйте анализ текста:**
   - Вставьте: "Служба безопасности банка. Код из смс?"
   - Должно показать high risk
3. **Протестируйте Live Mode:**
   - Перейдите на /live
   - Нажмите микрофон
   - Скажите фразу про банк и СМС код
4. **Проверьте все типы:**
   - Text, Link, Screenshot, Document, Audio

---

## 📞 Нужна помощь?

- **Архитектура:** см. `ARCHITECTURE.md`
- **Полная инструкция:** см. `DEPLOYMENT.md`
- **API документация:** см. `docs/API.md`
- **Тестовые кейсы:** см. `test-cases/scam-examples.json`

---

## ✅ Чеклист готовности

- [ ] Node.js 20+ установлен
- [ ] AWS CLI настроен (`aws configure`)
- [ ] AWS Bedrock модели включены
- [ ] `npm install` выполнен
- [ ] `cdk deploy` успешен
- [ ] Vercel деплой выполнен
- [ ] Environment variables добавлены
- [ ] Тестовый запрос работает

**Готово? Запускайте демо! 🚀**
