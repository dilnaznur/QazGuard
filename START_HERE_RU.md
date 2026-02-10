# ⚡ НАЧАТЬ ЗДЕСЬ - QazVerify

## 🎯 Самый простой путь запуска

### Минимальные требования:
- AWS аккаунт с $5k кредитов
- Node.js 20+
- 30 минут времени

---

## 📋 Пошаговая инструкция

### 1️⃣ Настроить AWS (5 минут)

```bash
# Установить AWS CLI
# macOS:
brew install awscli

# Windows:
# Скачать с https://aws.amazon.com/cli/

# Linux:
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Настроить credentials
aws configure
# Access Key: [получить в AWS Console → IAM]
# Secret Key: [получить в AWS Console → IAM]
# Region: us-east-1
# Format: json
```

### 2️⃣ Включить AI модели (2 минуты)

1. Откройте https://console.aws.amazon.com/bedrock/
2. Слева выберите **"Model access"**
3. Нажмите **"Manage model access"**
4. Включите галочки:
   - ✅ Anthropic Claude 3.5 Sonnet
   - ✅ Anthropic Claude 3 Haiku
5. Нажмите **"Request model access"**
6. Дождитесь статуса "Access granted" (обычно сразу)

**Без этого шага ничего не будет работать!**

### 3️⃣ Установить зависимости (3 минуты)

```bash
cd QazVerify

# Установить все
npm install

# Собрать shared библиотеку
npm run build --workspace=shared

# Собрать backend
npm run build --workspace=backend
```

### 4️⃣ Развернуть AWS инфраструктуру (15 минут)

```bash
# Установить CDK
npm install -g aws-cdk

# Перейти в infra
cd infra

# Установить зависимости
npm install

# Первый раз (инициализация)
cdk bootstrap

# Развернуть всё
cdk deploy --all --require-approval never
```

**Дождитесь окончания!** В конце вы увидите:

```
✅ QazVerifyStack

Outputs:
QazVerifyStack.ApiEndpoint = https://abc123.execute-api.us-east-1.amazonaws.com/prod/
QazVerifyStack.WebSocketEndpoint = ws://qazverify-ws-abc123.us-east-1.elb.amazonaws.com

Stack ARN:
arn:aws:cloudformation:us-east-1:...
```

**СКОПИРУЙТЕ ЭТИ URL!** Они нужны для следующего шага.

### 5️⃣ Развернуть Frontend (5 минут)

```bash
cd ../frontend

# Создать файл с настройками (ВСТАВЬТЕ СВОИ URL!)
cat > .env.local << 'EOF'
NEXT_PUBLIC_API_URL=https://ВАШ-API-ENDPOINT/prod
NEXT_PUBLIC_WS_URL=ws://ВАШ-WEBSOCKET-ENDPOINT
EOF

# Установить Vercel CLI
npm install -g vercel

# Войти в Vercel (откроется браузер)
vercel login

# Развернуть
vercel --prod
```

При вопросах нажимайте Enter (defaults).

После деплоя:
1. Зайдите на https://vercel.com/dashboard
2. Откройте ваш проект → **Settings** → **Environment Variables**
3. Добавьте переменные:
   - `NEXT_PUBLIC_API_URL` = `https://ВАШ-API-ENDPOINT/prod`
   - `NEXT_PUBLIC_WS_URL` = `ws://ВАШ-WEBSOCKET-ENDPOINT`
4. Нажмите **Redeploy**

### 6️⃣ Тест (2 минуты)

Откройте URL от Vercel (например: `https://qazverify.vercel.app`)

**Проверьте:**
1. Главная страница загружается ✅
2. Нажмите "Начать анализ"
3. Вкладка "Text" → вставьте:
   ```
   Служба безопасности банка Kaspi. Назовите код из СМС.
   ```
4. Нажмите "Analyze"
5. Должен появиться отчет с **высоким риском** (80-100) ✅

---

## ✅ ВСЁ РАБОТАЕТ!

Если вы видите отчет с красным индикатором риска - поздравляю, всё развернуто правильно! 🎉

---

## 🧪 Что тестировать дальше

### Анализ текста:
```
Добрый день! Я из службы безопасности банка.
Для вашей безопасности нам нужно проверить операцию.
Назовите код из смс который вам пришел.
Это срочно, счет может быть заблокирован!
```
**Ожидается:** Risk Score 85-95, флаги OTP_REQUEST, URGENCY, BANK_IMPERSONATION

### Анализ ссылки:
```
http://kaspi-kz.tk/verify-account
```
**Ожидается:** Высокий риск, suspicious TLD, typosquatting

### Live Mode:
1. Перейдите на `/live`
2. Разрешите микрофон
3. Скажите: "Служба безопасности банка, назовите код"
4. Должны появиться real-time транскрипт и алерты

---

## 💰 Стоимость

После деплоя AWS будет тратить:
- **ECS (WebSocket сервер):** ~$1.40/день ($42/месяц)
- **Lambda, DynamoDB, S3:** минимально
- **Bedrock (AI):** только когда используете (~$0.003 за анализ)

**С $5000 кредитов хватит на 500,000+ анализов**

Для экономии после тестов можно удалить:

```bash
cd infra
cdk destroy --all
```

---

## 🐛 Что-то не работает?

### API возвращает ошибку "Access Denied"

**Решение:** Проверьте что Bedrock модели включены:
```bash
aws bedrock list-foundation-models --region us-east-1
```

### Frontend не подключается к API

**Решение:** Проверьте `.env.local` и environment variables в Vercel

### WebSocket не работает

**Решение:** Проверьте что ECS сервис запущен:
```bash
aws ecs list-services --cluster qazverify-cluster
```

---

## 📚 Дополнительная информация

- **Полная документация:** `DEPLOYMENT.md`
- **Архитектура:** `ARCHITECTURE.md`
- **API методы:** `docs/API.md`
- **Тестовые примеры:** `test-cases/scam-examples.json`

---

## 🎓 Краткий FAQ

**Q: Нужны ли другие API ключи кроме AWS?**
A: Нет! Всё работает на AWS Bedrock.

**Q: Можно ли запустить локально без AWS?**
A: Частично. Frontend запустится, но анализ требует AWS сервисы.

**Q: Сколько времени на полный деплой?**
A: ~30 минут с нуля.

**Q: Можно ли использовать бесплатно?**
A: Да, если есть AWS credits или Free Tier (первые 12 месяцев).

**Q: Как удалить всё после теста?**
A: `cd infra && cdk destroy --all` + удалить проект в Vercel

---

## 🚀 Готовы к демо!

После успешного деплоя можете:
- ✅ Показывать работающий сервис
- ✅ Демонстрировать Live Mode
- ✅ Анализировать разные типы контента
- ✅ Объяснять архитектуру

**Удачи на Infomatrix 2026! 🏆**
